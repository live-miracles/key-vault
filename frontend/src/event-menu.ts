// What the event card's "more" menu offers. The server's answer (`can`) says what this person may
// do; this only turns it into menu lines. DOM-free, so a test can check it.

export interface EventMenuItem {
  action: "open-compare" | "edit-event" | "delete-event";
  label: string;
  icon: "history" | "pen" | "trash";
  danger: boolean;
}

export function eventMenuItems(
  event: { pending?: boolean; can: { rename: boolean; delete: boolean } },
  canSeeHistory: boolean,
): EventMenuItem[] {
  // An event still being saved has no history yet and cannot be renamed or deleted.
  if (event.pending) return [];
  const items: EventMenuItem[] = [];
  if (canSeeHistory)
    items.push({
      action: "open-compare",
      label: "History of this event",
      icon: "history",
      danger: false,
    });
  if (event.can.rename)
    items.push({
      action: "edit-event",
      label: "Edit name and date",
      icon: "pen",
      danger: false,
    });
  if (event.can.delete)
    items.push({
      action: "delete-event",
      label: "Delete event",
      icon: "trash",
      danger: true,
    });
  return items;
}
