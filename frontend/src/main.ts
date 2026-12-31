// Key Vault's page: starts the backend (the demo's, or the real one after sign-in), draws
// every screen from the loaded data, and sends clicks to the screen they belong to.

import "../output.css";

import { app } from "./app.ts";
import type { Backend, BackendConfig } from "./api-client.ts";
import {
  initBunryuModal,
  renderBunryuStatus,
  showBunryuModal,
  toggleBunryuSecrets,
  copyBunryuValue,
  replaceBunryuSecret,
} from "./bunryu.ts";
import { initControls, refreshDataBtn, toggleProfileMenu } from "./controls.ts";
import {
  deleteKeyById,
  copyAllForBunryu,
  initCopyAllHover,
  copySelectedKeyItem,
  renderDestinations,
  setDestinationSearch,
  toggleCopyAllMenu,
  toggleKeyMenu,
} from "./destinations.ts";
import {
  addKeyBtn,
  editKeyById,
  initKeyForm,
  pasteStreamKey,
  pickPlatform,
  saveKeyForm,
} from "./destination-form.ts";
import {
  $,
  copyTextValue,
  hearTapsEverywhere,
  hydrateIcons,
  setSaving,
  showErrorAlert,
} from "./dom.ts";
import {
  addEventBtn,
  deleteEventBtn,
  editEventBtn,
  initEventForm,
  renderEventList,
  renderEventPage,
  saveEventForm,
  selectEvent,
  showAllEvents,
  toggleEventMenu,
} from "./events.ts";
import { resolveEvent } from "./event-list.ts";
import { hideMenu } from "./menu.ts";
import {
  addInputBtn,
  deleteInputById,
  editInputById,
  initInputsDialog,
  saveInputForm,
  selectInput,
  showInputsModal,
} from "./inputs.ts";
import {
  addRoleBtn,
  cancelRoleInlineEdit,
  deleteRoleById,
  deleteSelectedRole,
  editRoleById,
  editSelectedRole,
  hideRoleContextMenu,
  renderRoleInputForRow,
  renderRoleTable,
  resetRoleInlineEdit,
  saveRoleInline,
  showShareModal,
} from "./roles.ts";
import {
  addAdminFromForm,
  removeAdminById,
  renderAdminsButton,
  showAdminsModal,
} from "./admins.ts";
import { registerServiceWorker } from "./pwa.ts";
import { onRouteChange, route } from "./route.ts";
import { initTheme, toggleTheme } from "./theme.ts";
import { initTips } from "./tips.ts";
import {
  closeCompare,
  loadOlderVersions,
  openCompare,
  restoreVersion,
  selectVersion,
  syncCompare,
  toggleDiffOnly,
  toggleReveal,
} from "./compare.ts";
import {
  loadOlderHistory,
  openCompareFromHistory,
  renderHistoryButton,
  restoreEventById,
  setHistoryFilter,
  showHistoryModal,
} from "./history.ts";

// Set at build time: the demo runs the server's operations in the page; the real site calls the
// Edge Function after Google sign-in.
declare const __KEY_VAULT_MODE__: "demo" | "real";
declare const __KEY_VAULT_CONFIG__: BackendConfig | null;

const DATA_REFRESH_MS = 5 * 60 * 1000;
const STATUS_REFRESH_MS = 30 * 1000;

// The event the page is on: the one in the address, or "" for the list of events.
// Before the first load nothing is known, so the address is kept as it is: correcting it then
// would drop the event a reloaded page was opened on.
function currentEventId(): string {
  const wanted = route.event();
  if (!app.loaded) return wanted ?? "";
  const id = resolveEvent(app.data, wanted);
  if (id !== (wanted ?? "")) route.fix({ event: id || null, view: null });
  return id;
}

function renderAll() {
  const eventId = currentEventId();
  syncCompare(eventId);
  renderEventPage(eventId);
  renderRoleTable();
  if (eventId) renderDestinations(eventId);
  renderBunryuStatus();
  renderHistoryButton();
  renderAdminsButton();
  $("#user-email").innerText = app.data.userEmail;
}

// The status report arrives on its own, every 30 seconds: only what shows it is drawn again, so
// a dialog being filled in is left alone.
function renderStatus() {
  renderBunryuStatus();
  const eventId = currentEventId();
  if (eventId) renderDestinations(eventId);
  else if (app.loaded) renderEventList();
}

let signOutHandler: () => void = () => {};
let signInHandler: () => void = () => {};

// Each data-action in index.html names what a click does.
function handleClick(event: MouseEvent) {
  const target =
    event.target instanceof Element
      ? event.target.closest<HTMLElement>("[data-action]")
      : null;
  if (!target) return;
  const keyId = target.closest<HTMLElement>("[data-key-id]")?.dataset.keyId;
  const inputId =
    target.closest<HTMLElement>("[data-input-id]")?.dataset.inputId;
  const roleId = target.closest<HTMLElement>("[data-role-id]")?.dataset.roleId;
  const trashId =
    target.closest<HTMLElement>("[data-trash-id]")?.dataset.trashId;
  const adminId =
    target.closest<HTMLElement>("[data-admin-id]")?.dataset.adminId;
  const clearSearch = () => {
    setDestinationSearch("", renderAll);
    $("#destination-search")?.focus();
  };

  const actions: Record<string, () => unknown> = {
    "add-event": () => addEventBtn(),
    "open-event": () => selectEvent(target.dataset.eventId ?? ""),
    "show-all-events": () => showAllEvents(),
    "show-event-menu": () => toggleEventMenu(target),
    "edit-event": () => editEventBtn(),
    "delete-event": () => deleteEventBtn(),
    "save-event": () => saveEventForm(event),
    "show-admins": () => showAdminsModal(),
    "add-admin": () => addAdminFromForm(),
    "remove-admin": () => removeAdminById(adminId),
    "show-history": () => showHistoryModal(),
    "history-older": () => loadOlderHistory(),
    "restore-event": () => restoreEventById(trashId),
    // From a line of the History dialog (which names the event), or the event's own button.
    "open-compare": () =>
      target.dataset.eventId
        ? openCompareFromHistory(target.dataset.eventId, target.dataset.change)
        : openCompare(currentEventId()),
    "compare-select": () => selectVersion(target.dataset.change),
    "compare-older": () => loadOlderVersions(),
    "compare-restore": () => restoreVersion(),
    "compare-close": () => closeCompare(),
    "compare-diff-only": () => toggleDiffOnly(),
    "compare-reveal": () => toggleReveal(target.dataset.reveal),
    "add-input": () => addInputBtn(),
    "show-inputs": () => showInputsModal(),
    "edit-input-by-id": () => editInputById(inputId),
    "delete-input-by-id": () => deleteInputById(inputId),
    "save-input": () => saveInputForm(event),
    "select-input": () => selectInput(target.dataset.input),
    "add-key": () => addKeyBtn(),
    "edit-key-by-id": () => editKeyById(keyId),
    "delete-key-by-id": () => deleteKeyById(keyId),
    "save-key": () => saveKeyForm(event),
    "pick-platform": () => pickPlatform(target.dataset.server),
    "paste-stream-key": () => pasteStreamKey(target.dataset.suffix || ""),
    "copy-text": () => copyTextValue(target.dataset.copyValue),
    "show-key-menu": () => toggleKeyMenu(target, keyId),
    "copy-selected-key-item": () =>
      copySelectedKeyItem(target.dataset.actionType),
    "show-copy-all-menu": () => toggleCopyAllMenu(target, event),
    "copy-all-for-bunryu": () => copyAllForBunryu(target.dataset.side),
    "clear-destination-search": clearSearch,
    "show-share": () => showShareModal(),
    "add-role": () => addRoleBtn(),
    "edit-role": () => editSelectedRole(),
    "delete-role": () => deleteSelectedRole(),
    "edit-role-by-id": () => editRoleById(roleId),
    "delete-role-by-id": () => deleteRoleById(roleId),
    "save-role-inline": () => saveRoleInline(target),
    "cancel-role-inline": () => cancelRoleInlineEdit(),
    "show-bunryu": () => showBunryuModal(),
    "toggle-bunryu-secrets": () => toggleBunryuSecrets(),
    "copy-bunryu-value": () => copyBunryuValue(target.dataset.field),
    "replace-bunryu-secret": () => replaceBunryuSecret(),
    "refresh-data": () => refreshDataBtn(),
    "toggle-theme": () => toggleTheme(),
    "toggle-profile-menu": () => toggleProfileMenu(),
    "sign-in": () => signInHandler(),
    "sign-out": () => signOutHandler(),
  };
  void actions[target.dataset.action ?? ""]?.();
}

async function startDemo(): Promise<Backend | null> {
  const { createDemoBackend } = await import("./demo/demo-backend.ts");
  return createDemoBackend();
}

async function startReal(): Promise<Backend | null> {
  const { startAuth } = await import("./auth.ts");
  const auth = await startAuth(__KEY_VAULT_CONFIG__ as BackendConfig);
  signInHandler = () => void auth.signIn();
  signOutHandler = () => void auth.signOut();
  return auth.signedIn ? auth.backend : null;
}

// The mode is fixed when the site is built, so the other one's code is not in the bundle.
const startBackend = () =>
  __KEY_VAULT_MODE__ === "demo" ? startDemo() : startReal();

async function start() {
  hydrateIcons();
  hearTapsEverywhere();
  initTheme();
  initControls();
  initTips();
  initCopyAllHover();
  initKeyForm();
  initBunryuModal();
  initEventForm();
  initInputsDialog();

  document.addEventListener("click", handleClick);
  document.addEventListener("click", (event) => {
    hideRoleContextMenu();
    // The buttons that open this menu decide for themselves whether it opens or closes.
    if (
      event.target instanceof Element &&
      event.target.closest(
        '[data-action="show-key-menu"], [data-action="show-copy-all-menu"], [data-action="show-event-menu"]',
      )
    )
      return;
    hideMenu();
  });
  document.addEventListener("change", (event) => {
    const target =
      event.target instanceof Element
        ? event.target.closest('[data-action="render-role-input"]')
        : null;
    if (target) renderRoleInputForRow(target as HTMLSelectElement);
  });
  $("#share-modal").addEventListener("close", resetRoleInlineEdit);
  $<HTMLSelectElement>("#history-filter").addEventListener("change", (event) =>
    setHistoryFilter((event.target as HTMLSelectElement).value),
  );

  // Enter in the admin's email box adds them, as it would in a form.
  $("#admin-email-input").addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    void addAdminFromForm();
  });

  const searchBox = $<HTMLInputElement>("#destination-search");
  searchBox.addEventListener("input", () =>
    setDestinationSearch(searchBox.value, renderAll),
  );
  searchBox.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && searchBox.value) {
      event.preventDefault();
      setDestinationSearch("", renderAll);
    }
  });

  onRouteChange(renderAll);
  window.addEventListener("popstate", renderAll);
  app.subscribe((kind) => (kind === "status" ? renderStatus() : renderAll()));

  // Nobody signed in yet: the sign-in panel is showing, and there is nothing to load.
  const backend = await startBackend();
  if (!backend) return;
  app.start(backend, {
    onError: (message) => showErrorAlert(message),
    onBusy: setSaving,
  });

  void app.refresh();
  void app.refreshStatus();
  setInterval(() => void app.refresh(), DATA_REFRESH_MS);
  setInterval(() => void app.refreshStatus(), STATUS_REFRESH_MS);
}

registerServiceWorker();
void start();
