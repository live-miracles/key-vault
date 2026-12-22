// Tips: one small bubble of our own, the same on a computer and on a phone, instead of the
// browser's `title` tooltip (which looks different in every browser, is slow, and never shows on
// a touch screen). The markup keeps writing plain `title`s. The first time a pointer or the
// keyboard reaches an element with one, its words move to `data-tip` so the browser has nothing
// to show, and an icon button with no other name gets them as its `aria-label`.
//
// - A mouse or pen: the bubble opens a moment after the pointer rests on the element, on any
//   element with a tip, buttons included, and closes when it leaves or the button is pressed.
// - The keyboard: it opens while the element has focus.
// - A finger: a tap on a badge, an "i" or a link name opens it until the next tap, a scroll or a
//   few seconds. Anything that does something when pressed (data-action, a link, a form
//   control) is left alone: its tap must do its job.

const SHOW_FOR_MS = 6000;
const HOVER_DELAY_MS = 350;
const GAP = 8;
const EDGE = 8;
const TIP_ELEMENT = "[title], [data-tip]";

let bubble: HTMLElement | null = null;
let owner: Element | null = null;
let timer: number | undefined;

// A pointer type that rests on things: a mouse or a pen. A finger and the keyboard do not.
function hovers(pointerType: string): boolean {
  return pointerType === "mouse" || pointerType === "pen";
}

function tipElement(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const elem = target.closest<HTMLElement>(TIP_ELEMENT);
  return elem && tipText(elem) ? elem : null;
}

function tipText(elem: HTMLElement): string {
  return elem.dataset.tip || elem.getAttribute("title") || "";
}

// Takes the browser's tip away from an element and keeps its words. Code that sets `title`
// again later (the theme button) is picked up the next time the pointer reaches it.
function claimTitle(elem: HTMLElement) {
  const title = elem.getAttribute("title");
  if (title === null) return;
  elem.removeAttribute("title");
  if (!title) return;
  elem.dataset.tip = title;
  const unnamed =
    !elem.hasAttribute("aria-label") &&
    !elem.hasAttribute("aria-labelledby") &&
    !elem.textContent?.trim();
  if (unnamed) elem.setAttribute("aria-label", title);
}

// The element a tap landed on that has a tip and does nothing else.
export function tipOwner(target: EventTarget | null): HTMLElement | null {
  const elem = tipElement(target);
  if (!elem) return null;
  if (elem.closest("[data-action], a[href], label, input, select, textarea"))
    return null;
  return elem;
}

function hideTip() {
  window.clearTimeout(timer);
  bubble?.remove();
  bubble = null;
  owner = null;
}

function showTip(elem: HTMLElement) {
  hideTip();
  const text = tipText(elem);
  if (!text) return;
  bubble = document.createElement("div");
  bubble.className = "tap-tip";
  bubble.setAttribute("role", "status");
  bubble.textContent = text;
  // Measured from the corner, so its width is the most it can be and not what is left of the
  // window to the right of where it happens to start.
  bubble.style.left = "0";
  bubble.style.top = "0";
  // Inside the open dialog if there is one, or it would sit behind the dialog's backdrop.
  (elem.closest("dialog[open]") ?? document.body).append(bubble);
  owner = elem;

  const rect = elem.getBoundingClientRect();
  const width = bubble.offsetWidth;
  const height = bubble.offsetHeight;
  const centred = rect.left + rect.width / 2 - width / 2;
  const left = Math.max(
    EDGE,
    Math.min(centred, window.innerWidth - width - EDGE),
  );
  const above = rect.top - height - GAP;
  const top = above >= EDGE ? above : rect.bottom + GAP;
  bubble.style.left = `${left}px`;
  bubble.style.top = `${top}px`;
  timer = window.setTimeout(hideTip, SHOW_FOR_MS);
}

// Opens the bubble for an element the pointer has rested on, once the delay has passed.
function showTipSoon(elem: HTMLElement) {
  hideTip();
  owner = elem;
  timer = window.setTimeout(() => showTip(elem), HOVER_DELAY_MS);
}

export function initTips() {
  document.addEventListener("pointerover", (event) => {
    const elem = tipElement(event.target);
    if (elem) claimTitle(elem);
    if (!hovers(event.pointerType)) return;
    if (!elem) return hideTip();
    if (elem !== owner) showTipSoon(elem);
  });
  document.addEventListener("pointerout", (event) => {
    // The pointer left the window, or a tip's owner for something with no tip.
    if (hovers(event.pointerType) && !event.relatedTarget) hideTip();
  });
  document.addEventListener("pointerdown", (event) => {
    if (hovers(event.pointerType)) hideTip();
  });
  document.addEventListener("focusin", (event) => {
    const elem = tipElement(event.target);
    if (!elem) return hideTip();
    claimTitle(elem);
    // Only for the keyboard: a tap or a click that focuses a button is not a reason to show one.
    if (elem.matches(":focus-visible")) showTip(elem);
  });
  document.addEventListener("focusout", hideTip);
  document.addEventListener("click", (event) => {
    // A mouse or a pen has had the bubble on hover, so a click only puts it away. This is
    // decided per click, not per device: a laptop with a touch screen has both. A finger (or the
    // keyboard, which has no hover) taps to open it.
    if (hovers(event.pointerType)) return hideTip();
    const elem = tipOwner(event.target);
    if (!elem) return hideTip();
    // A second tap on the same thing puts the tip away.
    if (elem === owner) return hideTip();
    showTip(elem);
  });
  document.addEventListener("scroll", hideTip, {
    capture: true,
    passive: true,
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hideTip();
  });
}
