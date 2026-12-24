// Drag to reorder: the items of a list or grid move aside as one is dragged over them, and the
// new order is handed on when it is let go. A mouse does this; a touch screen may not.

interface DragReorder {
  // Holds the items, the gaps between them included: letting go anywhere in it counts.
  area: HTMLElement;
  // The items inside `area` that can be dragged.
  selector: string;
  idOf: (item: HTMLElement) => string;
  // Whether the items sit side by side, so "after" means past the middle to the right rather
  // than downwards.
  across: () => boolean;
  // The ids as they are shown when the item is let go; they may be in the order they were.
  onDrop: (ids: string[]) => void;
  // The drag was given up (Escape, or let go elsewhere): show the saved order again.
  onCancel: () => void;
}

// What is known about an area from one drawing of its items to the next.
interface Area {
  options: DragReorder;
  // The id being dragged, or null when nothing is.
  dragged: string | null;
}

const areas = new WeakMap<HTMLElement, Area>();

const itemsOf = ({ options }: Area) => [
  ...options.area.querySelectorAll<HTMLElement>(options.selector),
];

// The area outlives its items, so it is listened to only once.
function listen(element: HTMLElement, area: Area) {
  element.addEventListener("dragover", (event) => {
    if (area.dragged !== null) event.preventDefault();
  });
  element.addEventListener("drop", (event) => {
    if (area.dragged === null) return;
    event.preventDefault();
    area.dragged = null;
    area.options.onDrop(itemsOf(area).map(area.options.idOf));
  });
}

// Call it each time the items are drawn anew.
export function bindDragReorder(options: DragReorder) {
  let area = areas.get(options.area);
  if (area) area.options = options;
  else {
    area = { options, dragged: null };
    areas.set(options.area, area);
    listen(options.area, area);
  }
  for (const item of itemsOf(area)) listenToItem(item, area);
}

function listenToItem(item: HTMLElement, area: Area) {
  const { idOf, across, onCancel } = area.options;
  item.addEventListener("dragstart", (event) => {
    area.dragged = idOf(item);
    item.classList.add("opacity-50");
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", area.dragged);
    }
  });
  item.addEventListener("dragover", (event) => {
    if (area.dragged === null || idOf(item) === area.dragged) return;
    const moving = itemsOf(area).find((other) => idOf(other) === area.dragged);
    if (!moving) return;
    const rect = item.getBoundingClientRect();
    const after = across()
      ? event.clientX > rect.left + rect.width / 2
      : event.clientY > rect.top + rect.height / 2;
    if (after) item.after(moving);
    else item.before(moving);
  });
  item.addEventListener("dragend", () => {
    item.classList.remove("opacity-50");
    // Still set: nothing took the drop.
    if (area.dragged === null) return;
    area.dragged = null;
    onCancel();
  });
}
