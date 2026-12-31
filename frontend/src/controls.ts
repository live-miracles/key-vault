// The refresh, bunryu and account controls in the top bar (#app-controls).

import { app } from "./app.ts";
import { $ } from "./dom.ts";
import { reloadForNewVersion } from "./pwa.ts";

// The account menu: who is signed in, and Sign out; on a phone also the buttons the top bar has
// no room for. It opens downward from the top bar, and closes on a choice, on any click elsewhere
// or on Escape.
function isProfileMenuOpen(): boolean {
  return (
    document.getElementById("profile-menu")?.classList.contains("open") ?? false
  );
}

export function setProfileMenu(open: boolean) {
  document.getElementById("profile-menu")?.classList.toggle("open", open);
  document
    .getElementById("profile-btn")
    ?.setAttribute("aria-expanded", String(open));
}

export function toggleProfileMenu() {
  setProfileMenu(!isProfileMenuOpen());
}

export function initControls() {
  document.addEventListener("click", (event) => {
    if (
      !(event.target instanceof Element) ||
      !event.target.closest("#profile-wrap") ||
      event.target.closest("#profile-menu [data-action]")
    ) {
      setProfileMenu(false);
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setProfileMenu(false);
  });
}

// Refreshes the data, and reloads the whole page instead when a newer version of the app is
// ready, so one press also brings the new scripts and styles.
export async function refreshDataBtn() {
  const button = $<HTMLButtonElement>("#refresh-data-btn");
  const cards = $("#key-cards");
  button.disabled = true;
  cards.classList.add("key-rows-refreshing");
  cards.setAttribute("aria-busy", "true");
  try {
    await Promise.all([
      reloadForNewVersion(),
      app.refresh(),
      app.refreshStatus(),
    ]);
  } finally {
    cards.classList.remove("key-rows-refreshing");
    cards.removeAttribute("aria-busy");
    button.disabled = false;
  }
}
