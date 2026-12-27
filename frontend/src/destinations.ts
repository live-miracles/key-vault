// The right-hand side of an event: the search box, the input banner and the destination cards,
// plus the small menu that copies a destination's links.

import {
  backupUrl,
  mainUrl,
} from "../../supabase/functions/_shared/platforms.ts";
import { actions, app } from "./app.ts";
import {
  bunryuOutputJson,
  bunryuOutputsJson,
  withLink,
} from "./bunryu-outputs.ts";
import type { OutputSide } from "./bunryu-outputs.ts";
import {
  bannerFor,
  inputBannerInnerHtml,
  lastEditText,
  renderDestinationList,
} from "./cards.ts";
import { $, confirmAction, copyTextValue, isHoverPointer } from "./dom.ts";
import { escapeHtml } from "./html.ts";
import { keyMenu } from "./key-menu.ts";
import type { KeyMenuItem } from "./key-menu.ts";
import { eventKeysOf, inputName, inputsOf } from "./model.ts";
import type { KeyItem } from "./model.ts";
import { hideMenu, menuItemHtml, menuOwner, openMenu } from "./menu.ts";
import { ALL_INPUTS } from "./overview.ts";
import { hideRoleContextMenu } from "./roles.ts";
import { matchesDestinationSearch } from "./search.ts";
import { renderInputPanel } from "./inputs.ts";

// What is typed in the search box above the destinations, and the event it was typed for.
let destinationSearch = "";
let destinationSearchEvent: string | null = null;
// The destinations the list shows right now: what "Copy all" copies.
let shownKeys: KeyItem[] = [];

export function setDestinationSearch(value: string, render: () => void) {
  destinationSearch = String(value ?? "");
  render();
}

// Shows the search box only when there is something to search, and says what it found.
function renderDestinationSearch(total: number, shown: number) {
  const input = $<HTMLInputElement>("#destination-search");
  $("#destination-search-box").classList.toggle("hidden", total === 0);
  if (input.value !== destinationSearch) input.value = destinationSearch;
  $("#destination-search-clear").classList.toggle("hidden", !destinationSearch);
  $("#destination-search-status").textContent = destinationSearch.trim()
    ? `${shown} of ${total} destination${total === 1 ? "" : "s"} in all inputs`
    : "";
}

// When the chosen input is in trouble, say so above its destinations.
function renderInputBanner(inputId: string) {
  const banner = $("#input-banner");
  const info = bannerFor(
    { data: app.data, report: app.status, nowMs: Date.now() },
    inputId,
  );
  banner.className = banner.className.replace(/input-banner-\w+/g, "").trim();
  banner.classList.toggle("hidden", !info);
  if (!info) {
    banner.textContent = "";
    return;
  }
  banner.classList.add(`input-banner-${info.state}`);
  banner.innerHTML = inputBannerInnerHtml(info);
}

// With nothing to show, say what to do next instead of leaving a blank list.
function renderKeysEmptyState(isEmpty: boolean, eventId: string) {
  const event = app.data.events.find((e) => e.id === eventId);
  const canAdd = Boolean(event?.can.addKeys);
  $("#keys-empty").classList.toggle("hidden", !isEmpty);
  $("#key-cards").classList.toggle("hidden", isEmpty);
  // A destination needs an input, so an event with none starts by adding one.
  const noInputs = inputsOf(app.data, eventId).length === 0;
  const canAddInput = Boolean(event?.can.manageInputs);
  const button = $("#keys-empty-add");
  const addsInput = noInputs && canAddInput;
  button.classList.toggle("hidden", noInputs ? !canAddInput : !canAdd);
  button.dataset.action = addsInput ? "add-input" : "add-key";
  $("#keys-empty-add-label").textContent = addsInput
    ? "Add your first input"
    : "Add your first destination";
  $("#keys-empty-title").textContent = noInputs
    ? "No inputs here yet"
    : "No destinations here yet";
  $("#keys-empty-text").textContent = noInputs
    ? canAddInput
      ? "An input is one feed of this event, for example “Hindi”. Add one for each feed, then add its destinations."
      : "An admin of this event needs to add its inputs before destinations can be added."
    : canAdd
      ? "Add a destination for each place you will go live, such as YouTube or Facebook. We will show you where to find the stream key."
      : "Nothing has been added for you to see yet.";
}

export function renderDestinations(eventId: string) {
  // A search belongs to the event it was typed in.
  if (destinationSearchEvent !== eventId) {
    destinationSearchEvent = eventId;
    destinationSearch = "";
  }
  const { data, status } = app;
  const eventKeys = eventKeysOf(data, eventId);
  // The left panel picks an input; the list shows only that input's destinations. Link
  // clashes are still checked against the whole event, so a filter never hides one.
  const input = renderInputPanel(eventId, eventKeys);
  const searching = destinationSearch.trim() !== "";
  // A search looks through the whole event, so a destination is found without first knowing
  // which input it is in. Under All or a search the cards come from several inputs, so each
  // section says which one it is.
  const grouped = searching || input === ALL_INPUTS;
  renderInputBanner(grouped ? "" : input);
  const keys = searching
    ? eventKeys.filter((k) =>
        matchesDestinationSearch(
          k,
          destinationSearch,
          inputName(data, k.input),
        ),
      )
    : input && input !== ALL_INPUTS
      ? eventKeys.filter((k) => k.input === input)
      : eventKeys;
  shownKeys = keys.filter((k) => !k.pending);
  renderDestinationSearch(eventKeys.length, keys.length);

  // A search with no match is not an empty input: say so, and do not offer to add one.
  const noMatch = searching && keys.length === 0;
  renderKeysEmptyState(keys.length === 0 && !noMatch, eventId);
  $("#keys-no-match").classList.toggle("hidden", !noMatch);
  if (noMatch) {
    $("#key-cards").classList.add("hidden");
    $("#keys-no-match-text").textContent =
      `Nothing matches “${destinationSearch.trim()}”. Try part of the name, the platform, the input or the stream key.`;
  }

  $("#key-cards").innerHTML = renderDestinationList(keys, eventKeys, grouped, {
    data,
    report: status,
    nowMs: Date.now(),
  });
  for (const card of document.querySelectorAll<HTMLElement>(
    "#key-cards [data-key-id]",
  )) {
    card.addEventListener("dblclick", (event) => {
      if (
        (event.target as Element).closest("button, a, input, select, textarea")
      )
        return;
      showLinksMenu(event, card.dataset.keyId);
    });
    watchLongPress(card);
  }
}

// A phone has no double-click, so holding a finger on a card opens the same menu.
const LONG_PRESS_MS = 500;
const LONG_PRESS_SLOP = 10;

function watchLongPress(card: HTMLElement) {
  let timer: number | undefined;
  let startX = 0;
  let startY = 0;
  const cancel = () => window.clearTimeout(timer);
  let touched = false;
  card.addEventListener("pointerdown", (event) => {
    touched = event.pointerType === "touch";
    if (!touched) return;
    if ((event.target as Element).closest("button, a, input, select, textarea"))
      return;
    startX = event.clientX;
    startY = event.clientY;
    cancel();
    timer = window.setTimeout(() => {
      // The lift of the finger that follows must not count as a tap on something else.
      const swallow = (click: Event) => click.stopPropagation();
      document.addEventListener("click", swallow, {
        capture: true,
        once: true,
      });
      window.setTimeout(
        () => document.removeEventListener("click", swallow, true),
        600,
      );
      showLinksMenu(
        { clientX: startX, clientY: startY, preventDefault() {} },
        card.dataset.keyId,
      );
    }, LONG_PRESS_MS);
  });
  card.addEventListener("pointermove", (event) => {
    if (
      Math.hypot(event.clientX - startX, event.clientY - startY) >
      LONG_PRESS_SLOP
    )
      cancel();
  });
  for (const type of ["pointerup", "pointercancel", "pointerleave"]) {
    card.addEventListener(type, cancel);
  }
  // The phone's own menu would open on the same hold.
  card.addEventListener("contextmenu", (event) => {
    if (touched && !(event.target as Element).closest("input, textarea")) {
      event.preventDefault();
    }
  });
}

export async function deleteKeyById(keyId: string | undefined) {
  const key = app.data.keys.find((k) => k.id === keyId);
  if (!key) return;
  if (
    !(await confirmAction(
      `Delete the destination "${key.name}"? This cannot be undone.`,
    ))
  )
    return;
  await actions.removeKey(key.id);
}

// ===== A destination's menu: copy, edit, delete =====
// Opened by the card's "more" button, and as a shortcut by double-clicking or holding the card.
// It copies the name, a link as it is, or a link as the {name, url} JSON that bunryu takes when
// pasted; and it edits and deletes the destination.

const KEY_MENU = "key";
const COPY_ALL_MENU = "copy-all";
let menuKeyId: string | null = null;

// The "more" button: opens the menu under the button, or closes it if it is already open there.
export function toggleKeyMenu(button: HTMLElement, keyId: string | undefined) {
  if (menuOwner() === KEY_MENU && menuKeyId === keyId) return hideMenu();
  showLinksMenu(
    { clientX: 0, clientY: 0, preventDefault() {} },
    keyId,
    button.getBoundingClientRect(),
  );
}

function showLinksMenu(
  event: Pick<MouseEvent, "clientX" | "clientY" | "preventDefault">,
  keyId: string | undefined,
  anchor?: DOMRect,
) {
  event.preventDefault();
  const key = app.data.keys.find((k) => k.id === keyId);
  if (!key || key.pending) return hideMenu();

  menuKeyId = key.id;
  hideRoleContextMenu();

  const { copy, manage } = keyMenu({
    pending: key.pending,
    canChange: key.canChange,
    name: key.name,
    main: mainUrl(key),
    backup: backupUrl(key),
    watchLink: key.link ?? "",
  });
  const line = (item: KeyMenuItem) =>
    menuItemHtml(
      item.action,
      `data-key-id="${escapeHtml(key.id)}" ${item.type ? `data-action-type="${item.type}"` : ""}`,
      item.label,
      { icon: item.icon, danger: item.danger },
    );
  // Who last changed it: a plain line at the foot of the menu, which a tap can read as well as
  // a hover could.
  const edited = lastEditText(key);
  const parts = [
    copy.map(line).join(""),
    manage.map(line).join(""),
    edited
      ? `<li class="menu-note" role="presentation">${escapeHtml(edited)}</li>`
      : "",
  ].filter(Boolean);
  if (!copy.length && !manage.length) return hideMenu();
  openMenu(
    KEY_MENU,
    parts.join('<li class="menu-separator" role="separator"></li>'),
    event,
    anchor,
  );
}

export async function copySelectedKeyItem(type: string | undefined) {
  hideMenu();
  const key = app.data.keys.find((k) => k.id === menuKeyId);
  if (!key) return;
  if (type === "name") return copyTextValue(key.name);
  if (type === "watch-link") return copyTextValue(key.link);
  if (type === "main-url") return copyTextValue(mainUrl(key));
  if (type === "backup-url") return copyTextValue(backupUrl(key));
  if (type !== "main" && type !== "backup") return;
  const json = bunryuOutputJson(key, type);
  if (json) await copyTextValue(json);
}

// ===== Copy all: every destination in the list, as the outputs bunryu pastes into a pipeline =====
// Copy all, beside the search box, is a menu and not a button that copies: it offers Main and
// Backup, and copies what the list shows (the chosen input, every input under All, or the search
// results). A mouse opens it by resting on it, like a menu bar, and it closes when the mouse
// leaves; a tap or a key press opens and closes it.

const COPY_ALL_LEAVE_MS = 250;

function isCopyAllMenuOpen(): boolean {
  return menuOwner() === COPY_ALL_MENU;
}

// A press on the button. With a mouse the menu is already open from the hover, so the press
// leaves it open instead of closing it again.
export function toggleCopyAllMenu(button: HTMLElement, event: Event) {
  if (isCopyAllMenuOpen()) {
    const byMouse =
      event instanceof PointerEvent && isHoverPointer(event.pointerType);
    return byMouse ? undefined : hideMenu();
  }
  showCopyAllMenu(button);
}

export function initCopyAllHover() {
  const button = $("#copy-all-btn");
  const menu = $("#key-links-menu");
  let leaveTimer: number | undefined;
  const stay = () => window.clearTimeout(leaveTimer);
  // A short wait, so the mouse can cross the gap between the button and its menu.
  const leave = (event: PointerEvent) => {
    if (!isHoverPointer(event.pointerType)) return;
    stay();
    leaveTimer = window.setTimeout(() => {
      if (isCopyAllMenuOpen()) hideMenu();
    }, COPY_ALL_LEAVE_MS);
  };
  button.addEventListener("pointerenter", (event) => {
    if (!isHoverPointer(event.pointerType)) return;
    stay();
    if (!isCopyAllMenuOpen()) showCopyAllMenu(button);
  });
  button.addEventListener("pointerleave", leave);
  menu.addEventListener("pointerenter", stay);
  menu.addEventListener("pointerleave", leave);
}

function showCopyAllMenu(button: HTMLElement) {
  menuKeyId = null;
  hideRoleContextMenu();
  const sides: { side: OutputSide; label: string }[] = [
    { side: "main", label: "Main" },
    { side: "backup", label: "Backup" },
  ];
  const items = sides
    .map(({ side, label }) => ({
      side,
      label,
      count: withLink(shownKeys, side).length,
    }))
    .filter((item) => item.count > 0)
    .map((item) =>
      menuItemHtml(
        "copy-all-for-bunryu",
        `data-side="${item.side}"`,
        `Copy all ${item.label} for bunryu (${item.count})`,
      ),
    );
  if (!items.length) return hideMenu();
  openMenu(
    COPY_ALL_MENU,
    items.join(""),
    { clientX: 0, clientY: 0 },
    button.getBoundingClientRect(),
  );
}

export async function copyAllForBunryu(side: string | undefined) {
  hideMenu();
  if (side !== "main" && side !== "backup") return;
  await copyTextValue(bunryuOutputsJson(shownKeys, side));
}
