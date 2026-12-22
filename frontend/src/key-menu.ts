// What a destination card's "more" menu offers. The card itself only shows the links; copying,
// editing and deleting live here. DOM-free, so a test can check it.

export interface KeyMenuItem {
  action: "copy-selected-key-item" | "edit-key-by-id" | "delete-key-by-id";
  // For a copy: what is copied (read by `copySelectedKeyItem`).
  type?: "name" | "main" | "backup";
  label: string;
  icon: "copy" | "pen" | "trash";
  danger: boolean;
}

export interface KeyMenu {
  copy: KeyMenuItem[];
  // Edit and delete, shown under a divider; empty for someone who may not change the destination.
  manage: KeyMenuItem[];
}

export function keyMenu(key: {
  pending?: boolean;
  canChange: boolean;
  name: string;
  main: string;
  backup: string;
}): KeyMenu {
  // A destination still being saved has nothing to copy or change yet.
  if (key.pending) return { copy: [], manage: [] };
  const copy: KeyMenuItem[] = [];
  const add = (type: "name" | "main" | "backup", label: string) =>
    copy.push({
      action: "copy-selected-key-item",
      type,
      label,
      icon: "copy",
      danger: false,
    });
  if (key.name) add("name", "Copy name");
  if (key.main) add("main", "Copy Main for bunryu");
  if (key.backup) add("backup", "Copy Backup for bunryu");
  const manage: KeyMenuItem[] = key.canChange
    ? [
        {
          action: "edit-key-by-id",
          label: "Edit",
          icon: "pen",
          danger: false,
        },
        {
          action: "delete-key-by-id",
          label: "Delete",
          icon: "trash",
          danger: true,
        },
      ]
    : [];
  return { copy, manage };
}
