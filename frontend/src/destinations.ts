// The right-hand side of an event: the search box, the input banner and the destination cards,
// plus the small menu that copies a destination's links.

import {
  backupUrl,
  mainUrl,
} from "../../supabase/functions/_shared/platforms.ts";
import { actions, app } from "./app.ts";
import { bunryuOutputsJson, withLink } from "./bunryu-outputs.ts";
import type { OutputSide } from "./bunryu-outputs.ts";
import {
  bannerFor,
  inputBannerInnerHtml,
  renderDestinationList,
} from "./cards.ts";
import { $, confirmAction, copyTextValue, isHoverPointer } from "./dom.ts";
import { escapeHtml, iconSvg } from "./html.ts";
import { eventKeysOf, inputName, inputsOf } from "./model.ts";
import type { KeyItem } from "./model.ts";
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

// ===== The menu that copies from a destination =====
// Opened by the card's "more" button, and as a shortcut by double-clicking or holding the card.
// It copies the name, or one link as the {name, url} JSON that bunryu takes when pasted.

let menuKeyId: string | null = null;
// Whether the open menu is the "Copy all" one, which belongs to no single destination.
let copyAllMenuOpen = false;

export function hideLinksMenu() {
  $("#key-links-menu")?.classList.add("hidden");
}

// The "more" button: opens the menu under the button, or closes it if it is already open there.
export function toggleKeyMenu(button: HTMLElement, keyId: string | undefined) {
  const menu = $("#key-links-menu");
  if (!menu.classList.contains("hidden") && menuKeyId === keyId)
    return hideLinksMenu();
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
  if (!key || key.pending) return hideLinksMenu();

  menuKeyId = key.id;
  copyAllMenuOpen = false;
  hideRoleContextMenu();

  const copyActions = [
    { type: "name", label: "Copy name", show: Boolean(key.name) },
    {
      type: "main",
      label: "Copy Main for bunryu",
      show: Boolean(mainUrl(key)),
    },
    {
      type: "backup",
      label: "Copy Backup for bunryu",
      show: Boolean(backupUrl(key)),
    },
  ]
    .filter((action) => action.show)
    .map((action) =>
      menuItemHtml(
        "copy-selected-key-item",
        `data-action-type="${action.type}"`,
        action.label,
      ),
    );
  if (!copyActions.length) return hideLinksMenu();
  openMenu(copyActions.join(""), event, anchor);
}

function menuItemHtml(
  action: string,
  attributes: string,
  label: string,
): string {
  return `
        <li>
            <button type="button" data-action="${action}" ${attributes}>
                ${iconSvg("copy")}
                <span>${escapeHtml(label)}</span>
            </button>
        </li>
    `;
}

// Fills the menu and puts it by the click, or under the button when there is one.
function openMenu(
  itemsHtml: string,
  event: Pick<MouseEvent, "clientX" | "clientY">,
  anchor?: DOMRect,
) {
  $("#key-links-menu-options").innerHTML = itemsHtml;

  const menu = $("#key-links-menu");
  menu.classList.remove("hidden");
  const rect = menu.getBoundingClientRect();
  const margin = 8;
  let x: number;
  let y: number;
  if (anchor) {
    // Under the button, its right edge lined up; above it when there is no room below.
    x = anchor.right - rect.width;
    y = anchor.bottom + 4;
    if (y + rect.height > window.innerHeight - margin)
      y = anchor.top - rect.height - 4;
  } else {
    x = event.clientX;
    y = event.clientY - rect.height / 2;
    if (x + rect.width > window.innerWidth)
      x = window.innerWidth - rect.width - margin;
    if (y < margin || y + rect.height > window.innerHeight - margin) {
      if (event.clientY + rect.height + margin <= window.innerHeight)
        y = event.clientY;
      else if (event.clientY - rect.height - margin >= 0)
        y = event.clientY - rect.height;
      else
        y = Math.min(
          window.innerHeight - rect.height - margin,
          Math.max(margin, y),
        );
    }
  }
  x = Math.min(x, window.innerWidth - rect.width - margin);
  y = Math.min(y, window.innerHeight - rect.height - margin);
  menu.style.left = `${Math.max(margin, x)}px`;
  menu.style.top = `${Math.max(margin, y)}px`;
}

export async function copySelectedKeyItem(type: string | undefined) {
  hideLinksMenu();
  const key = app.data.keys.find((k) => k.id === menuKeyId);
  if (!key) return;
  if (type === "name") return copyTextValue(key.name);
  const url = type === "backup" ? backupUrl(key) : mainUrl(key);
  if (!url) return;
  await copyTextValue(JSON.stringify({ name: key.name, url }));
}

// ===== Copy all: every destination in the list, as the outputs bunryu pastes into a pipeline =====
// Copy all, beside the search box, is a menu and not a button that copies: it offers Main and
// Backup, and copies what the list shows (the chosen input, every input under All, or the search
// results). A mouse opens it by resting on it, like a menu bar, and it closes when the mouse
// leaves; a tap or a key press opens and closes it.

const COPY_ALL_LEAVE_MS = 250;

function isCopyAllMenuOpen(): boolean {
  return copyAllMenuOpen && !$("#key-links-menu").classList.contains("hidden");
}

// A press on the button. With a mouse the menu is already open from the hover, so the press
// leaves it open instead of closing it again.
export function toggleCopyAllMenu(button: HTMLElement, event: Event) {
  if (isCopyAllMenuOpen()) {
    const byMouse =
      event instanceof PointerEvent && isHoverPointer(event.pointerType);
    return byMouse ? undefined : hideLinksMenu();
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
      if (isCopyAllMenuOpen()) hideLinksMenu();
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
  copyAllMenuOpen = true;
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
  if (!items.length) return hideLinksMenu();
  openMenu(
    items.join(""),
    { clientX: 0, clientY: 0 },
    button.getBoundingClientRect(),
  );
}

export async function copyAllForBunryu(side: string | undefined) {
  hideLinksMenu();
  if (side !== "main" && side !== "backup") return;
  await copyTextValue(bunryuOutputsJson(shownKeys, side));
}
