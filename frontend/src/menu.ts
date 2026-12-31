// The one small popup menu (#key-links-menu) that three buttons share: a destination's "more",
// "Copy all" and the event's "more". Only one is open at a time. Whoever opens it says who
// it is for (its owner), so a second press on the same button can close it.
//
// On a phone it is a sheet at the foot of the screen (input.css): the place worked out here is
// not used, the title says what the menu is about, and a tap on the backdrop closes it.

import { $ } from "./dom.ts";
import { escapeHtml, iconSvg } from "./html.ts";

let owner: string | null = null;

export function hideMenu() {
  owner = null;
  $("#key-links-menu")?.classList.add("hidden");
  $("#menu-backdrop")?.classList.add("hidden");
}

// Who the open menu belongs to, or null when none is open.
export function menuOwner(): string | null {
  return $("#key-links-menu").classList.contains("hidden") ? null : owner;
}

export function menuItemHtml(
  action: string,
  attributes: string,
  label: string,
  { icon = "copy", danger = false } = {},
): string {
  return `
        <li>
            <button type="button" data-action="${action}" ${attributes} ${danger ? 'class="text-error"' : ""}>
                ${iconSvg(icon)}
                <span>${escapeHtml(label)}</span>
            </button>
        </li>
    `;
}

// Fills the menu and puts it by the click, or under the button when there is one.
export function openMenu(
  menuFor: string,
  title: string,
  itemsHtml: string,
  event: Pick<MouseEvent, "clientX" | "clientY">,
  anchor?: DOMRect,
) {
  owner = menuFor;
  $("#key-links-menu-title").textContent = title;
  $("#key-links-menu-options").innerHTML = itemsHtml;
  $("#menu-backdrop").classList.remove("hidden");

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
