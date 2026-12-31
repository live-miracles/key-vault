// Drag to reorder a list that runs down the page, with a mouse or a finger: the item follows the
// pointer, the others move aside, and the new order is handed on when it is let go.
//
// It uses pointer events and not the browser's own drag and drop, which a phone either lacks or
// mixes up with scrolling. Nothing is moved in the page until the drop: a touch is lost when the
// element under it is taken out of the page, even for a moment.

export interface Box {
  top: number;
  height: number;
}

interface DragReorder {
  // Holds the items.
  area: HTMLElement;
  // The items inside `area` that can be dragged.
  selector: string;
  // The part of an item to drag it by. Without one a mouse can drag the whole item and a finger
  // cannot, because there a finger scrolls.
  handle?: string;
  // What scrolls when the pointer is near its top or bottom edge.
  scroller: HTMLElement;
  idOf: (item: HTMLElement) => string;
  // The ids in their new order; only called when it changed.
  onDrop: (ids: string[]) => void;
  // The drag ended with nothing moved. The page may have skipped a redraw meanwhile.
  onCancel: () => void;
}

const START_AFTER_PX = 4;
const EDGE_PX = 48;
const SCROLL_STEP_PX = 8;

// Where the item at `from` lands when it has been dragged `offset` pixels down (or up, if
// negative): it passes another once its leading edge is over that one's middle.
export function dropIndex(boxes: Box[], from: number, offset: number): number {
  const moving = boxes[from];
  if (!moving) return from;
  const top = moving.top + offset;
  const bottom = top + moving.height;
  const middle = (box: Box) => box.top + box.height / 2;
  if (offset < 0) {
    const passed = boxes.findIndex((box, i) => i < from && top < middle(box));
    return passed === -1 ? from : passed;
  }
  return boxes.reduce(
    (to, box, i) => (i > from && bottom > middle(box) ? i : to),
    from,
  );
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  const moved = items.filter((_, i) => i !== from);
  moved.splice(to, 0, items[from]);
  return moved;
}

const bound = new WeakMap<HTMLElement, DragReorder>();
let draggingIn: HTMLElement | null = null;

// While this is true the items must not be drawn again: the one being dragged would be lost.
export function isReordering(area: HTMLElement): boolean {
  return draggingIn === area;
}

// The area outlives its items, so calling this on each drawing only replaces the options.
export function bindDragReorder(options: DragReorder) {
  const { area } = options;
  const isNew = !bound.has(area);
  bound.set(area, options);
  if (!isNew) return;
  area.addEventListener("pointerdown", (event) => {
    const current = bound.get(area);
    if (current) waitForDrag(event, current);
  });
}

function waitForDrag(down: PointerEvent, options: DragReorder) {
  if (draggingIn || down.button !== 0 || !down.isPrimary) return;
  if (!(down.target instanceof Element)) return;
  if (options.handle) {
    if (!down.target.closest(options.handle)) return;
  } else if (down.pointerType !== "mouse") return;
  const item = down.target.closest<HTMLElement>(options.selector);
  if (!item) return;

  // A press that never moves is a click, and is left alone.
  const waiting = new AbortController();
  const { signal } = waiting;
  document.addEventListener(
    "pointermove",
    (move) => {
      if (move.pointerId !== down.pointerId) return;
      if (Math.abs(move.clientY - down.clientY) < START_AFTER_PX) return;
      waiting.abort();
      if (item.isConnected) startDrag(item, down, options);
    },
    { signal },
  );
  for (const type of ["pointerup", "pointercancel"])
    document.addEventListener(type, () => waiting.abort(), { signal });
}

function startDrag(
  item: HTMLElement,
  down: PointerEvent,
  { area, selector, scroller, idOf, onDrop, onCancel }: DragReorder,
) {
  const items = [...area.querySelectorAll<HTMLElement>(selector)];
  const boxes: Box[] = items.map((other) => {
    const { top, height } = other.getBoundingClientRect();
    return { top, height };
  });
  const from = items.indexOf(item);
  const own = boxes[from];
  const first = boxes[0];
  const last = boxes.at(-1) as Box;
  // How far the others move: the dragged item's height and the gap beside it.
  const neighbour = boxes[from + 1] ?? boxes[from - 1];
  const step = neighbour ? Math.abs(neighbour.top - own.top) : own.height;
  const startScroll = scroller.scrollTop;
  let pointerY = down.clientY;
  let to = from;
  let frame = 0;

  draggingIn = area;
  area.classList.add("reordering");
  item.classList.add("reorder-lifted");
  // A mouse let go outside the window is still heard.
  item.setPointerCapture?.(down.pointerId);

  const place = () => {
    const wanted = pointerY - down.clientY + scroller.scrollTop - startScroll;
    // Kept inside the list.
    const offset = Math.min(
      Math.max(wanted, first.top - own.top),
      last.top + last.height - own.top - own.height,
    );
    to = dropIndex(boxes, from, offset);
    items.forEach((other, i) => {
      let shift = 0;
      if (i === from) shift = offset;
      else if (i > from && i <= to) shift = -step;
      else if (i < from && i >= to) shift = step;
      other.style.transform = shift ? `translateY(${shift}px)` : "";
    });
  };
  const scrollAtEdge = () => {
    const { top, bottom } = scroller.getBoundingClientRect();
    const before = scroller.scrollTop;
    if (pointerY < top + EDGE_PX) scroller.scrollTop -= SCROLL_STEP_PX;
    else if (pointerY > bottom - EDGE_PX) scroller.scrollTop += SCROLL_STEP_PX;
    if (scroller.scrollTop !== before) place();
    frame = requestAnimationFrame(scrollAtEdge);
  };

  const listening = new AbortController();
  const { signal } = listening;
  const finish = (dropped: boolean) => {
    listening.abort();
    cancelAnimationFrame(frame);
    draggingIn = null;
    area.classList.remove("reordering");
    item.classList.remove("reorder-lifted");
    for (const other of items) other.style.transform = "";
    if (!dropped || to === from) return onCancel();
    if (to > from) items[to]?.after(item);
    else items[to]?.before(item);
    onDrop(moveItem(items, from, to).map(idOf));
  };

  document.addEventListener(
    "pointermove",
    (move) => {
      if (move.pointerId !== down.pointerId) return;
      pointerY = move.clientY;
      place();
    },
    { signal },
  );
  document.addEventListener(
    "pointerup",
    (up) => {
      if (up.pointerId !== down.pointerId) return;
      // The click that follows the drop must not also open the item.
      const swallow = (click: Event) => click.stopPropagation();
      document.addEventListener("click", swallow, { capture: true });
      setTimeout(() => document.removeEventListener("click", swallow, true), 0);
      finish(true);
    },
    { signal },
  );
  document.addEventListener(
    "pointercancel",
    (event) => {
      if (event.pointerId === down.pointerId) finish(false);
    },
    { signal },
  );
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape") return;
      // Only the drag is given up; a dialog around the list stays open.
      event.preventDefault();
      event.stopPropagation();
      finish(false);
    },
    { signal, capture: true },
  );
  frame = requestAnimationFrame(scrollAtEdge);
}
