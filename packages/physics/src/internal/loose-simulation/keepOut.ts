import type { ILooseCase } from "./ILooseCase";
import type { ILoosePair } from "./ILoosePair";
import { readPairs } from "./readPairs";

/**
 * Push points out of the solids in which they lie, once and by the shortest way.
 *
 * What overlapped at the begin may stay as deep as it then was, as cloth on a body whose solids are a little too wide.
 *
 * @param pairs The points with the solids that they meet.
 * @param places Three numbers for each point. They are changed.
 * @param sunk Metres by which each pair may overlap, by its slot. Absent at the begin, where nothing is pushed.
 * @returns What each pair still overlaps of that, and the greatest depth that is left.
 */
export function keepOut(
  one: ILooseCase,
  pairs: readonly ILoosePair[],
  places: Float64Array,
  second: number,
  sunk: Float64Array | null,
): { readonly sunk: Float64Array; readonly depth: number } {
  const begun: Float64Array = places.slice();
  const kept: Float64Array = new Float64Array((one.masses.length + one.lengths.length) * one.solids.length);
  const readings = readPairs(one, pairs, places, new Float64Array(0), second, one.distance);
  if (readings.length === 0) return { sunk: kept, depth: 0 };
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
    kept[slot] = sunk ? Math.min(sunk[slot], depth) : depth;
    const out: number = depth - kept[slot] - wentOut(index);
    if (!(out > 0)) continue;
    places[3 * item] += out * x;
    places[3 * item + 1] += out * y;
    places[3 * item + 2] += out * z;
  }
  const depth: number = readings.reduce(
    (most, { distance }, index) => (distance < 0 ? Math.max(most, -distance - wentOut(index)) : most),
    0,
  );
  return { sunk: kept, depth };
}
