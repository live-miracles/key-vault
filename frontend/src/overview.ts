// The input list beside an event's destinations: which inputs it shows and which one is chosen.

import { inputsOf } from "./model.ts";
import type { LoadedData } from "./model.ts";

// The first item of the input list: every destination of the event, whatever its input.
export const ALL_INPUTS = "all";

// The inputs listed for an event: its own, in the order its admins gave them, then any input
// a destination still points at that the event does not have, so such a destination is never
// hidden.
export function listEventInputs(
  data: Pick<LoadedData, "inputs">,
  eventId: string,
  keys: { input: string }[],
): string[] {
  const own = inputsOf(data, eventId).map((input) => input.id);
  const strays = [...new Set(keys.map((key) => key.input))].filter(
    (id) => !own.includes(id),
  );
  return own.concat(strays);
}

// What to show: the wanted input when it is in the list, otherwise All. An event with no
// inputs has nothing to choose ('').
export function resolveInputFilter(
  inputIds: string[],
  wanted: string | null,
): string {
  if (inputIds.length === 0) return "";
  return wanted && inputIds.includes(wanted) ? wanted : ALL_INPUTS;
}
