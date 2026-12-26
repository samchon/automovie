import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import { separatePieces } from "./separatePieces";

/** Share of the wanted distance at which two pieces count as met. */
const TOUCHES: number = 1 / 1_024;

/** Maximum conservative-advancement probes before returning the current conservative share. */
const MAX_PROBES: number = 128;

/**
 * Find when two straight pieces first come as near to each other as they may, while their points
 * go straight from one place to another.
 *
 * No two places of the pieces come nearer to each other than the greatest difference of the ways
 * of their ends. So the pieces are carried on by the part of the way that is surely free, and
 * their distance is read there anew, until it is used up or the way is done. Nothing passes
 * between two readings.
 *
 * @param before Places of all points at the begin, three numbers each.
 * @param after The same at the end.
 * @param first Two points of the first piece.
 * @param second Two points of the second piece.
 * @param near Metres that both keep between their middles.
 * @param measure Distance probe between two segments (defaults to {@link separatePieces}).
 * @returns The share of the way at which they meet, or `null` when they do not.
 * @reference Li, Kaufman and Jiang, Codimensional incremental potential contact, ACM TOG 40(4),
 *   2021, section 4.3: additive continuous collision detection, which carries on by a bound of
 *   the way in the same manner.
 */
export function meetPieces(
  before: Float64Array,
  after: Float64Array,
  first: readonly [number, number],
  second: readonly [number, number],
  near: number,
  measure: typeof separatePieces = separatePieces,
): number | null {
  const a0: number = 3 * first[0];
  const b0: number = 3 * first[1];
  const c0: number = 3 * second[0];
  const d0: number = 3 * second[1];
  let way: number = 0;
  for (let i: number = 0; i < 2; ++i) {
    const ai: number = i === 0 ? a0 : b0;
    for (let j: number = 0; j < 2; ++j) {
      const bj: number = j === 0 ? c0 : d0;
      const dx: number =
        after[ai]! - before[ai]! - (after[bj]! - before[bj]!);
      const dy: number =
        after[ai + 1]! - before[ai + 1]! - (after[bj + 1]! - before[bj + 1]!);
      const dz: number =
        after[ai + 2]! - before[ai + 2]! - (after[bj + 2]! - before[bj + 2]!);
      const dist: number = Math3.hypot(dx, dy, dz);
      if (!Number.isFinite(dist)) return 0;
      if (dist > way) way = dist;
    }
  }
  if (!Number.isFinite(near)) return 0;
  const pa: [number, number, number] = [0, 0, 0];
  const pb: [number, number, number] = [0, 0, 0];
  const pc: [number, number, number] = [0, 0, 0];
  const pd: [number, number, number] = [0, 0, 0];
  let share: number = 0;
  for (let probes: number = 0; probes < MAX_PROBES; ++probes) {
    for (let axis: number = 0; axis < 3; ++axis) {
      pa[axis] = before[a0 + axis]! + share * (after[a0 + axis]! - before[a0 + axis]!);
      pb[axis] = before[b0 + axis]! + share * (after[b0 + axis]! - before[b0 + axis]!);
      pc[axis] = before[c0 + axis]! + share * (after[c0 + axis]! - before[c0 + axis]!);
      pd[axis] = before[d0 + axis]! + share * (after[d0 + axis]! - before[d0 + axis]!);
    }
    const free: number = measure(pa, pb, pc, pd) - near;
    if (!Number.isFinite(free)) return share;
    if (free < 0 || (share > 0 && free < TOUCHES * near)) return share;
    if (free >= (1 - share) * way) return null;
    if (!(way > 0)) return share;
    const step: number = Math.max(free, TOUCHES * near) / way;
    const next: number = share + step;
    if (!(next > share)) return share;
    share = next;
    if (share >= 1) return null;
  }
  return share;
}
