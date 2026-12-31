// The list of inputs beside an event's destinations, and adding, renaming, deleting and
// reordering them. The list is the open event's own: its admins manage it right here.

import { actions, app } from "./app.ts";
import { inputDotHtml, inputLabelHtml, troubleCountsHtml } from "./cards.ts";
import { $, confirmAction } from "./dom.ts";
import { bindDragReorder, isReordering, moveItem } from "./drag-reorder.ts";
import { escapeHtml, iconSvg } from "./html.ts";
import { inputsOf } from "./model.ts";
import type { KeyItem } from "./model.ts";
import { ALL_INPUTS, listEventInputs, resolveInputFilter } from "./overview.ts";
import { route } from "./route.ts";

// The input the list last scrolled to, so a redraw does not undo the reader's own scrolling.
let scrolledTo = "";

// The input the event view is showing, so adding a destination can start on it. Empty under All.
let shownInputId = "";
export function shownInput(): string {
  return shownInputId;
}

// The list on the left: this event's own inputs, one of them always chosen. Returns the choice.
export function renderInputPanel(
  eventId: string,
  eventKeys: KeyItem[],
): string {
  const { data, status } = app;
  const ctx = { data, report: status, nowMs: Date.now() };
  const inputIds = listEventInputs(data, eventId, eventKeys);
  const selected = resolveInputFilter(inputIds, route.input());
  shownInputId = selected === ALL_INPUTS ? "" : selected;
  const canManage = Boolean(
    data.events.find((e) => e.id === eventId)?.can.manageInputs,
  );

  const row = (input: string, keys: KeyItem[]) => {
    const active = input === selected;
    const own = data.inputs.find((i) => i.id === input && i.event === eventId);
    const isPending = Boolean(own?.pending);
    const manage = canManage && own && !isPending;
    // Shown on hover only; a touch screen has the "Edit inputs" dialog instead. Delete is never greyed out: if the input is still used, clicking
    // it says what to remove first.
    const tools = manage
      ? `<span class="lang-tools">
                    <button type="button" class="btn btn-ghost btn-square btn-xs" aria-label="Rename input ${escapeHtml(own.name)}" data-action="edit-input-by-id">${iconSvg("pen")}</button>
                    <button type="button" class="btn btn-ghost btn-square btn-xs btn-ghost-danger" aria-label="Delete input ${escapeHtml(own.name)}" data-action="delete-input-by-id">${iconSvg("trash")}</button>
               </span>`
      : "";
    const count = isPending
      ? '<span class="loading loading-dots loading-xs" role="status" aria-label="Saving"></span>'
      : `<span class="lang-item-count">${keys.length}</span>`;
    return `
            <div class="lang-row ${active ? "lang-row-active" : ""}" data-input-id="${escapeHtml(input)}" ${manage ? "data-movable" : ""}>
                <button type="button" class="lang-item ${active ? "lang-item-active" : ""}" data-action="select-input" data-input="${escapeHtml(input)}" aria-pressed="${active}">
                    ${inputDotHtml(input, status)}
                    <span class="lang-item-name">${inputLabelHtml(data, input)}</span>
                    <span class="lang-item-pills">${troubleCountsHtml(keys, ctx)}</span>
                    ${count}
                </button>
                ${tools}
            </div>`;
  };
  // All comes first and counts every destination of the event. It has no tools: it is not an
  // input, so it cannot be renamed, deleted or moved.
  const allRow = () => {
    const active = selected === ALL_INPUTS;
    return `
            <div class="lang-row ${active ? "lang-row-active" : ""}">
                <button type="button" class="lang-item ${active ? "lang-item-active" : ""}" data-action="select-input" data-input="${ALL_INPUTS}" aria-pressed="${active}">
                    <span class="lang-item-name">All</span>
                    <span class="lang-item-pills">${troubleCountsHtml(eventKeys, ctx)}</span>
                    <span class="lang-item-count">${eventKeys.length}</span>
                </button>
            </div>`;
  };
  // The way to add one is the last line of the list, where the new input will appear.
  const addRow = canManage
    ? `<button type="button" class="add-row" data-action="add-input">${iconSvg("plus")}<span>Add input</span></button>`
    : "";
  renderInputsDialog();
  $("#edit-inputs-btn").classList.toggle(
    "hidden",
    !canManage || inputsOf(data, eventId).length === 0,
  );
  const list = $("#input-list");
  // The list is drawn again when the drag ends.
  if (isReordering(list)) return selected;
  list.innerHTML =
    (inputIds.length ? allRow() : "") +
    inputIds
      .map((input) =>
        row(
          input,
          eventKeys.filter((key) => key.input === input),
        ),
      )
      .join("") +
    addRow;

  // On a phone the list is a row of chips: the chosen one is brought into view.
  if (scrolledTo !== selected) {
    scrolledTo = selected;
    const chosen = list.querySelector<HTMLElement>(".lang-row-active");
    if (chosen)
      list.scrollLeft +=
        chosen.getBoundingClientRect().left -
        list.getBoundingClientRect().left -
        (list.clientWidth - chosen.offsetWidth) / 2;
  }

  bindDragReorder({
    area: list,
    selector: ".lang-row[data-movable]",
    scroller: list,
    idOf: (item) => item.dataset.inputId ?? "",
    onDrop: (ids) => void reorderInputs(ids),
    onCancel: () => route.refresh(),
  });
  return selected;
}

export function selectInput(input: string | undefined) {
  route.go({ input: input && input !== ALL_INPUTS ? input : null });
  // On a phone the page may be scrolled far down another input's cards: start at the first.
  const layout = $("#event-layout");
  const hidden =
    layout.getBoundingClientRect().top -
    $(".event-body").getBoundingClientRect().top;
  if (hidden > 0) layout.scrollTop -= hidden;
}

// ===== Edit inputs: the same tools as a dialog, for a touch screen, which has no hover and
// where a finger on the list scrolls it. =====

export function showInputsModal() {
  if (!canManageInputs(route.event())) return;
  const dialog = $<HTMLDialogElement>("#inputs-modal");
  dialog.showModal();
  renderInputsDialog();
}

function renderInputsDialog() {
  const dialog = $<HTMLDialogElement>("#inputs-modal");
  if (!dialog.open) return;
  const eventId = route.event() ?? "";
  if (!canManageInputs(eventId)) return dialog.close();
  const list = $("#inputs-rows");
  if (isReordering(list)) return;
  const inputs = inputsOf(app.data, eventId);
  // A redraw replaces the button that has the keyboard's focus: give it back.
  const focused = document.activeElement?.closest<HTMLElement>(
    "#inputs-rows [data-action]",
  );
  const focusedId =
    focused?.closest<HTMLElement>("[data-input-id]")?.dataset.inputId;

  list.innerHTML = inputs.length
    ? inputs
        .map((input, index) => {
          const name = escapeHtml(input.name);
          const tools = input.pending
            ? '<span class="loading loading-dots loading-xs" role="status" aria-label="Saving"></span>'
            : `<button type="button" class="btn btn-ghost btn-square btn-sm" aria-label="Rename input ${name}" data-action="edit-input-by-id">${iconSvg("pen")}</button>
               <button type="button" class="btn btn-ghost btn-square btn-sm btn-ghost-danger" aria-label="Delete input ${name}" data-action="delete-input-by-id">${iconSvg("trash")}</button>`;
          return `
            <li class="inputs-row" data-input-id="${escapeHtml(input.id)}">
                <button type="button" class="inputs-grip" aria-label="Move ${name}, ${index + 1} of ${inputs.length}. Drag it, or press the up or down arrow key." data-action="move-input">${iconSvg("grip")}</button>
                <span class="inputs-name">${name}</span>
                ${tools}
            </li>`;
        })
        .join("")
    : '<li class="role-empty">No inputs yet.</li>';

  if (focusedId)
    list
      .querySelector<HTMLElement>(
        `[data-input-id="${CSS.escape(focusedId)}"] [data-action="${focused?.dataset.action}"]`,
      )
      ?.focus();

  bindDragReorder({
    area: list,
    selector: ".inputs-row",
    handle: ".inputs-grip",
    scroller: $("#inputs-scroll"),
    idOf: (item) => item.dataset.inputId ?? "",
    onDrop: (ids) => void reorderInputs(ids),
    onCancel: () => route.refresh(),
  });
}

export function initInputsDialog() {
  $("#inputs-rows").addEventListener("keydown", (event) => {
    const by = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    const row = (event.target as Element)
      .closest(".inputs-grip")
      ?.closest<HTMLElement>("[data-input-id]");
    if (!by || !row) return;
    event.preventDefault();
    const ids = inputsOf(app.data, route.event() ?? "").map((i) => i.id);
    const from = ids.indexOf(row.dataset.inputId ?? "");
    const to = from + by;
    if (from < 0 || to < 0 || to >= ids.length) return;
    void reorderInputs(moveItem(ids, from, to));
  });
}

// ===== Add, rename, delete =====

function openInputModal({ id, name }: { id: string; name: string }) {
  $<HTMLInputElement>("#input-id-field").value = id;
  $<HTMLInputElement>("#input-name-field").value = name;
  $("#input-modal-title").innerText = id ? "Edit input" : "Add an input";
  $("#save-input-btn").innerText = id ? "Save changes" : "Add input";
  ($("#input-name-field").nextElementSibling as HTMLElement).innerText = "";
  $("#input-name-field").classList.remove("input-error");
  $<HTMLDialogElement>("#input-modal").showModal();
  $("#input-name-field").focus();
}

function canManageInputs(eventId: string | null): boolean {
  return Boolean(
    app.data.events.find((e) => e.id === eventId)?.can.manageInputs,
  );
}

export function addInputBtn() {
  if (!canManageInputs(route.event())) return;
  openInputModal({ id: "", name: "" });
}

export function editInputById(inputId: string | undefined) {
  const input = app.data.inputs.find((i) => i.id === inputId);
  if (!input || !canManageInputs(input.event)) return;
  openInputModal(input);
}

export async function saveInputForm(event: Event) {
  const eventId = route.event() ?? "";
  const id = $<HTMLInputElement>("#input-id-field").value.trim();
  const name = $<HTMLInputElement>("#input-name-field").value.trim();
  const errorElem = $("#input-name-field").nextElementSibling as HTMLElement;
  const fail = (message: string) => {
    errorElem.innerText = message;
    $("#input-name-field").classList.add("input-error");
    event.preventDefault();
  };

  if (!canManageInputs(eventId)) {
    event.preventDefault();
    return;
  }
  if (name === "")
    return fail('Please type the name of the input, for example "Hindi".');
  // A name only has to differ from the other inputs of this event.
  const taken = app.data.inputs.some(
    (i) =>
      i.event === eventId &&
      i.id !== id &&
      i.name.trim().toLowerCase() === name.toLowerCase(),
  );
  if (taken) return fail("This event already has an input with this name.");

  if (id) await actions.renameInput(id, name);
  // A new input is opened straight away, ready for its first destination.
  else
    await actions.addInput(eventId, name, (newId) =>
      route.go({ input: newId }),
    );
}

export async function deleteInputById(inputId: string | undefined) {
  const input = app.data.inputs.find((i) => i.id === inputId);
  if (!input || !canManageInputs(input.event)) return;
  if (
    !(await confirmAction(
      `Delete the input "${input.name}"? This cannot be undone.`,
    ))
  )
    return;

  if (route.input() === input.id) route.fix({ input: null });
  await actions.removeInput(input.id);
}

// ===== Reordering: drag an input in the list on the left, or in Edit inputs. The order is that event's own. =====

async function reorderInputs(ids: string[]) {
  const eventId = route.event() ?? "";
  const own = inputsOf(app.data, eventId);
  // While an input is still being saved the list is not complete, so it cannot be ordered.
  if (
    ids.join("|") === own.map((input) => input.id).join("|") ||
    own.some((i) => i.pending)
  ) {
    route.refresh();
    return;
  }
  await actions.reorderInputs(eventId, ids);
}
