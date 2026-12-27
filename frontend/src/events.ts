// The list of events and the open event's own card: opening, adding, editing and deleting.

import {
  cleanDates,
  datesProblem,
} from "../../supabase/functions/_shared/schedule.ts";
import { TRASH_DAYS } from "../../supabase/functions/_shared/types.ts";
import { actions, app } from "./app.ts";
import { $, confirmAction } from "./dom.ts";
import {
  describeDates,
  eventTileHtml,
  groupEvents,
  hasEventList,
} from "./event-list.ts";
import { eventMenuItems } from "./event-menu.ts";
import { localDay } from "./format.ts";
import { hideMenu, menuItemHtml, menuOwner, openMenu } from "./menu.ts";
import { route } from "./route.ts";

const NAME_PATTERN = /^[a-zA-Z0-9_\- ]*$/;

function show(selector: string, visible: boolean) {
  $(selector).classList.toggle("hidden", !visible);
}

// Opens an event, and by default its input list on All.
export function selectEvent(eventId: string, input: string | null = null) {
  route.go({ event: eventId, view: null, input });
}

export function showAllEvents() {
  route.go({ event: null, view: null, input: null });
}

// The "All events" page, one card for each event.
export function renderEventList() {
  const ctx = { data: app.data, report: app.status, nowMs: Date.now() };
  const { current, over } = groupEvents(app.data.events, ctx.nowMs);
  const tiles = (events: typeof current) =>
    events.map((event) => eventTileHtml(event, ctx)).join("");
  $("#event-tiles").innerHTML = tiles(current);
  $("#over-tiles").innerHTML = tiles(over);
  show("#over-events", over.length > 0);
}

// Shows the open event, or with none ("") the list of events.
export function renderEventPage(eventId: string) {
  const { data } = app;
  const event = data.events.find((e) => e.id === eventId);
  const hasEvents = data.events.length > 0;
  // Before the first load there is nothing to list, so the loading event view stays.
  const onList = app.loaded && !eventId;
  // Someone who can add events starts on the list even while it is empty.
  const nothing = !hasEvents && !data.canCreateEvents;

  // An event is named in its own card, beside the controls that act on it alone.
  $("#event-card-name").innerText = event?.name || "";
  $("#event-card-name").title = event?.name || "";

  const dates = event
    ? describeDates(event, Date.now())
    : { when: "", over: "" };
  $("#event-card-date").innerText = [dates.when, dates.over]
    .filter(Boolean)
    .join(" · ");
  show("#event-card-date", Boolean(dates.when));

  $<HTMLButtonElement>("#add-event-btn").disabled = !data.canCreateEvents;
  show("#add-event-btn", data.canCreateEvents);
  show("#event-menu-btn", Boolean(event && menuItemsOf(event.id).length));

  $("#no-events-email").innerText = data.userEmail || "your email address";
  show("#no-events-access", nothing);
  $("#no-events-access").classList.toggle("flex", nothing);
  show("#key-table", !nothing);
  show("#event-list", onList);
  show("#event-layout", !onList);
  show("#event-list-empty", !hasEvents);
  show("#all-events-btn", hasEventList(data));
  if (onList) renderEventList();

  // Who may see or change who has access, and add destinations, is the server's answer.
  show("#show-roles-btn", Boolean(event?.can.viewRoles));
  const canManageRoles = Boolean(event && event.can.addRoleTypes.length > 0);
  show("#add-role-btn", canManageRoles);
  show("#edit-role-btn", canManageRoles);
  show("#delete-role-btn", canManageRoles);
  show("#add-key-btn", Boolean(event?.can.addKeys));
}

// Edit, Delete and History live in one menu on the event card, so the card is not a row of
// icons. What it offers is the server's answer for this person.
const EVENT_MENU = "event";

function menuItemsOf(eventId: string) {
  const event = app.data.events.find((e) => e.id === eventId);
  return event ? eventMenuItems(event, app.data.canSeeHistory) : [];
}

export function toggleEventMenu(button: HTMLElement) {
  if (menuOwner() === EVENT_MENU) return hideMenu();
  const items = menuItemsOf(route.event() ?? "");
  if (!items.length) return;
  openMenu(
    EVENT_MENU,
    items
      .map((item) =>
        menuItemHtml(item.action, "", item.label, {
          icon: item.icon,
          danger: item.danger,
        }),
      )
      .join(""),
    { clientX: 0, clientY: 0 },
    button.getBoundingClientRect(),
  );
}

export async function addEventBtn() {
  if (!app.data.canCreateEvents) return;
  $<HTMLButtonElement>("#add-event-btn").disabled = true;
  await actions.addEvent((id) => selectEvent(id));
  $<HTMLButtonElement>("#add-event-btn").disabled = !app.data.canCreateEvents;
}

export function editEventBtn() {
  const event = app.data.events.find((e) => e.id === route.event());
  if (!event) return;
  $<HTMLInputElement>("#event-id-input").value = event.id;
  $<HTMLInputElement>("#event-name-input").value = event.name;
  $<HTMLInputElement>("#event-date-input").value = event.date;
  $<HTMLInputElement>("#event-last-day-input").value = event.lastDay;
  ($("#event-name-input").nextElementSibling as HTMLElement).innerText = "";
  $("#event-date-error").innerText = "";
  $<HTMLDialogElement>("#event-modal").showModal();
}

export async function saveEventForm(evt: Event) {
  const id = $<HTMLInputElement>("#event-id-input").value.trim();
  const name = $<HTMLInputElement>("#event-name-input").value.trim();

  const errorElem = $("#event-name-input").nextElementSibling as HTMLElement;
  if (name === "") {
    errorElem.innerText = "Name can't be empty";
    evt.preventDefault();
    return;
  }
  if (!NAME_PATTERN.test(name)) {
    errorElem.innerText = "Only letters, numbers, spaces, -, _";
    evt.preventDefault();
    return;
  }
  errorElem.innerText = "";

  const dateInput = $<HTMLInputElement>("#event-date-input");
  const lastDayInput = $<HTMLInputElement>("#event-last-day-input");
  const dates = cleanDates(dateInput.value, lastDayInput.value);
  const event = app.data.events.find((e) => e.id === id);
  const redated =
    dates.date !== event?.date || dates.lastDay !== event?.lastDay;
  // A date typed only in part reads as empty, which would clear it unnoticed.
  const problem =
    dateInput.validity.badInput || lastDayInput.validity.badInput
      ? "Finish typing the date, or clear it."
      : redated
        ? datesProblem(dates, localDay())
        : "";
  $("#event-date-error").innerText = problem;
  if (problem) {
    evt.preventDefault();
    return;
  }

  await actions.editEvent(id, { name, ...dates });
}

export async function deleteEventBtn() {
  const event = app.data.events.find((e) => e.id === route.event());
  if (!event) return;
  const kept = `It is kept for ${TRASH_DAYS} days, and an admin can bring it back from History.`;
  if (!(await confirmAction(`Delete the event "${event.name}"? ${kept}`)))
    return;

  await actions.deleteEvent(event.id, showAllEvents);
}
