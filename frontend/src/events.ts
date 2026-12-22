// The event bar and the event's own card: which event is open, adding, renaming and deleting.

import { TRASH_DAYS } from "../../supabase/functions/_shared/types.ts";
import { actions, app } from "./app.ts";
import { $, confirmAction } from "./dom.ts";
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

export function renderEventBar(eventId: string) {
  const { data } = app;
  const event = data.events.find((e) => e.id === eventId);
  const hasEvents = data.events.length > 0;

  // An event is named in its own card, beside the controls that act on it alone.
  $("#event-card-name").innerText = event?.name || "";
  $("#event-card-name").title = event?.name || "";

  $<HTMLButtonElement>("#add-event-btn").disabled = !data.canCreateEvents;
  show("#add-event-btn", data.canCreateEvents);
  show("#event-menu-btn", Boolean(event && menuItemsOf(event.id).length));

  $("#no-events-message").innerText = data.canCreateEvents
    ? "No events currently configured. Please add them."
    : "No events are available for the signed-in email:";
  $("#no-events-email").innerText = data.canCreateEvents
    ? ""
    : `${data.userEmail || "unknown email"}.`;
  show("#no-events-access", !hasEvents);
  $("#no-events-access").classList.toggle("flex", !hasEvents);
  show("#key-table", hasEvents);

  // Who may see or change who has access, and add destinations, is the server's answer.
  show("#show-roles-btn", Boolean(event?.can.viewRoles));
  const canManageRoles = Boolean(event && event.can.addRoleTypes.length > 0);
  show("#add-role-btn", canManageRoles);
  show("#edit-role-btn", canManageRoles);
  show("#delete-role-btn", canManageRoles);
  show("#add-key-btn", Boolean(event?.can.addKeys));

  $(".tabs").replaceChildren(
    ...data.events.map((e) => {
      const tab = document.createElement("a");
      tab.role = "tab";
      tab.className = `tab ${eventId === e.id ? "tab-active" : ""}`;
      tab.textContent = e.name;
      tab.addEventListener("click", () => selectEvent(e.id));
      return tab;
    }),
  );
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

  await actions.deleteEvent(event.id, (next) => selectEvent(next));
}
