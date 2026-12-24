import type { ILooseClose } from "./ILooseClose";
import type { ILooseSweep } from "./ILooseSweep";

/** Share of a gap that each side may cross in a step, so that both together leave a part of it. */
const SHARE: number = 17 / 40;

/**
 * Keep loose matter from going through each other: each point stays on its side of a plane in the middle of a gap.
 *
 * Both sides go along with their mean way, and beyond that each may cross less than a half of the gap. What leads and
 * what does not answer go their way, and the other side makes room.
 *
 * @returns The greatest closing over its gap, above 1 where something may have passed, or the greatest cut over the
 *   way that counts as nothing when that is more.
 * @reference Wu, Wang and Wang, A safe and fast repulsion method for GPU-based cloth self collisions, ACM Transactions on
 *   Graphics 40, 2020: the way of each vertex bounded so that no edge can cross another.
 */
export function limitMoves(
  { places, before, lightness }: ILooseSweep,
  close: readonly ILooseClose[],
  distance: number,
): number {
  let cut: number = 0;
  let worst: number = 0;
  function wayOf(point: number, up: readonly number[]): number {
    return up[0] * (places[3 *
      point] -
      before[3 *
      point]) +
      up[1] * (places[3 * point +
      1] -
      before[3 * point +
      1]) +
      up[2] * (places[3 * point +
      2] -
      before[3 * point +
      2]);
  }
  for (let pass: number = 0; pass <= PASSES; ++pass)
    for (const { points, own, up, gap, still } of close) {
      const ways: readonly number[] = points.map((point) => wayOf(point, up));
      const [least, most]: [number, number] = [
        Math.min(...ways.slice(0, own)),
        Math.max(...ways.slice(own)),
      ];
      const closes: number = most - least;
      if (pass === PASSES) {
        worst = Math.max(worst, closes / gap);
        continue;
      }
      if (closes <= 2 * SHARE * gap) continue;
      const firsts: boolean = still === 0 ||
        points.slice(0, own).some((
        point,
      ) => lightness[point] === 0);
      const others: boolean = still === 1 ||
        points.slice(own).some((point) => lightness[point] === 0);
      const mean: number = firsts && !others
        ? least + SHARE * gap
        : others && !firsts
          ? most - SHARE * gap
          : (least + most) / 2;
      for (const [k, point] of points.entries()) {
        if (lightness[point] === 0 || still === (k < own ? 0 : 1)) continue;
        const more: number = k < own
          ? Math.max(0, mean - SHARE * gap - ways[k])
          : Math.min(0, mean + SHARE * gap - ways[k]);
        if (more === 0) continue;
        for (let axis: number = 0; axis < 3; ++axis)
          places[3 * point +
          axis] += more * up[axis];
        cut = Math.max(cut, Math.abs(more));
      }
    }
  return Math.max(worst, cut / distance);
}

/** Passes over all gaps. What the last one leaves shows in the way. */
const PASSES: number = 3;
