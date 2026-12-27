import type { ILooseCase } from "./ILooseCase";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseState } from "./ILooseState";
import { readPairs } from "./readPairs";

/**
 * Push points out of the solids in which they lie, once and by the shortest way.
 *
 * What overlapped at the begin may stay as deep as it then was, as cloth on a body whose solids are a little too wide.
 *
 * @param pairs The points with the solids that they meet.
 * @param places Three numbers for each point. They are changed.
 * @param known What each pair keeps, with how far it may overlap. Absent at the begin, where nothing is pushed.
 * @returns The same with what each pair still overlaps, and the greatest depth that is left.
 */
export function keepOut(
  one: ILooseCase,
  pairs: readonly ILoosePair[],
  places: Float64Array,
  second: number,
  known: ILooseState["marks"] | null,
): Pick<ILooseState, "marks"> & { readonly depth: number } {
  const begun: Float64Array = places.slice();
  const marks: ILooseState["marks"] = new Map();
  for (const [slot, mark] of known ??
    [])
    if (mark.mark !== 0) marks.set(slot, { ...mark, sunk: 0 });
  const readings = readPairs(
    one,
    pairs,
    places,
    new Float64Array(0),
    second,
    one.distance,
  );
  if (readings.length === 0) return { marks, depth: 0 };
  /** Metres that a point went along the way out of a solid since the distances were read. */
  function wentOut(index: number): number {
    const { item } = pairs[index];
    const { normal: { x, y, z } } = readings[index];
    return x * (places[3 * item] - begun[3 * item]) +
      y * (places[3 * item + 1] - begun[3 * item + 1]) +
      z * (places[3 * item + 2] - begun[3 * item + 2]);
  }
  for (const [index, { item, slot }] of pairs.entries()) {
    const { distance, normal: { x, y, z } } = readings[index];
    const depth: number = -distance;
    if (!(depth > 0)) continue;
    const sunk: number = known
      ? Math.min(known.get(slot)?.sunk ?? 0, depth)
      : depth;
    if (sunk > 0)
      marks.set(slot, { mark: 0, anchor: [0, 0, 0], ...marks.get(slot), sunk });
    const out: number = depth - sunk - wentOut(index);
    if (!(out > 0)) continue;
    places[3 * item] += out * x;
    places[3 * item + 1] += out * y;
    places[3 * item + 2] += out * z;
  }
  const depth: number = readings.reduce(
    (most, { distance }, index) => (distance < 0
      ? Math.max(most, -distance - wentOut(index))
      : most),
    0,
  );
  return { marks, depth };
}
