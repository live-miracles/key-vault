// What the "for bunryu" copies put on the clipboard: the JSON that bunryu's own Copy buttons make,
// an array of outputs for a pipeline or one object for its open output form. Pure.

import {
  backupUrl,
  mainUrl,
} from "../../supabase/functions/_shared/platforms.ts";
import type { Destination } from "../../supabase/functions/_shared/platforms.ts";

export type OutputSide = "main" | "backup";

type Copyable = Destination & { name: string; link?: string };

function urlOf(key: Copyable, side: OutputSide): string {
  return side === "backup" ? backupUrl(key) : mainUrl(key);
}

// The destinations that have a link on this side. Instagram has no backup, for example, so it
// is left out of a backup copy instead of producing an output with no address.
export function withLink<T extends Copyable>(
  keys: readonly T[],
  side: OutputSide,
): T[] {
  return keys.filter((key) => urlOf(key, side) !== "");
}

// One destination, to paste into bunryu's output form, or "" when it has no link on this side.
// The encodings are left out, so the form keeps the ones already chosen there.
export function bunryuOutputJson(key: Copyable, side: OutputSide): string {
  const url = urlOf(key, side);
  if (!url) return "";
  return JSON.stringify({ name: key.name, url, watchUrl: key.link ?? "" });
}

// bunryu's output list needs a name, both encodings and a destination for every output.
// "copy" is bunryu's own default for both: the stream is passed on as it arrives. The watch
// link travels with the output, as it does when bunryu copies its own.
export function bunryuOutputsJson(
  keys: readonly Copyable[],
  side: OutputSide,
): string {
  return JSON.stringify(
    withLink(keys, side).map((key) => ({
      name: key.name,
      videoEncoding: "copy",
      url: urlOf(key, side),
      audioEncoding: "copy",
      watchUrl: key.link ?? "",
    })),
    null,
    2,
  );
}
