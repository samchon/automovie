import type { ILooseLap } from "./ILooseLap";

/**
 * Take the places at which a cord touches a cord off the end of its memory, as {@link packLaps} wrote them.
 *
 * @returns What stands before them, and the places. `null` when they are none.
 */
export function unpackLaps(
  memory: Float64Array,
): { readonly memory: Float64Array; readonly laps: readonly ILooseLap[] } | null {
  const size: number = memory[memory.length - 1];
  const from: number = memory.length - 1 - size;
  // A memory comes from outside of the request, and one that is too short has no size at its end.
  const holds: boolean = size >= 0 && from >= 0 && size % LAP === 0;
  if (!holds) return null;
  const laps: ILooseLap[] = [];
  for (let at: number = from; at < from + size; at += LAP) {
    const [a, b, mark, x, y, z, s, t, sunk] = memory.subarray(at, at + LAP);
    if (mark !== 0 && mark !== 1 && mark !== 2 && mark !== 3 && mark !== 5)
      return null;
    laps.push({ a, b, mark, anchor: [x, y, z], feet: [s, t], sunk });
  }
  return { memory: memory.subarray(0, from), laps };
}

/** Numbers of one place at which cords touch. */
const LAP: number = 9;
