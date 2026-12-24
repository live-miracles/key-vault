// The list of events and the open event's own card: opening, adding, renaming and deleting.

import { TRASH_DAYS } from "../../supabase/functions/_shared/types.ts";
import { actions, app } from "./app.ts";
import { $, confirmAction } from "./dom.ts";
import { bindDragReorder } from "./drag-reorder.ts";
import { eventTileHtml, hasEventList } from "./event-list.ts";
import { eventMenuItems } from "./event-menu.ts";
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
  $("#event-tiles").innerHTML = app.data.events
    .map((event) => eventTileHtml(event, ctx))
    .join("");

  // The grid around the cards, so letting go in a gap between two still counts.
  const grid = $("#event-tiles").parentElement as HTMLElement;
  bindDragReorder({
    area: grid,
    selector: '.event-tile[draggable="true"]',
    idOf: (tile) => tile.dataset.eventId ?? "",
    across: () =>
      getComputedStyle(grid).gridTemplateColumns.split(" ").length > 1,
    onDrop: (ids) => void reorderEvents(ids),
    onCancel: () => route.refresh(),
  });
}

async function reorderEvents(ids: string[]) {
  const { events } = app.data;
  // While an event is still being saved the list is not complete, so it cannot be ordered.
  if (
    ids.join("|") === events.map((e) => e.id).join("|") ||
    events.some((e) => e.pending)
  ) {
    route.refresh();
    return;
  }
  await actions.reorderEvents(ids);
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

// Rename, Delete and History live in one menu on the event card, so the card is not a row of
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

  await actions.renameEvent(id, name);
}

export async function deleteEventBtn() {
  const event = app.data.events.find((e) => e.id === route.event());
  if (!event) return;
  const kept = `It is kept for ${TRASH_DAYS} days, and an admin can bring it back from History.`;
  if (!(await confirmAction(`Delete the event "${event.name}"? ${kept}`)))
    return;

  await actions.deleteEvent(event.id, showAllEvents);
}
