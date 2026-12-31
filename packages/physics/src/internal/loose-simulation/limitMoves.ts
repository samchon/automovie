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
 * @returns The greatest closing over its gap, above 1 where something may have passed, and the greatest cut in metres.
 * @reference Wu, Wang and Wang, A safe and fast repulsion method for GPU-based cloth self collisions, ACM Transactions on
 *   Graphics 40, 2020: the way of each vertex bounded so that no edge can cross another.
 */
export function limitMoves(
  { places, before, lightness, workspace }: Pick<ILooseSweep, "places" | "before" | "lightness" | "workspace">,
  close: readonly ILooseClose[],
): { readonly closes: number; readonly cut: number } {
  let cut: number = 0;
  let worst: number = 0;
  /** The way of each point of a pair along its gap. */
  const ways: number[] = [];
  for (let pass: number = 0; pass <= PASSES; ++pass) {
    if (close.length) workspace?.work.debit("operations", close.length);
    worst = 0;
    let changed: boolean = false;
    for (const { points, shares, own, up, gap, still } of close) {
      let [least, most]: [number, number] = [Infinity, -Infinity];
      for (let k: number = 0; k < points.length; ++k) {
        const at: number = 3 * points[k]!;
        ways[k] = up[0]! * (places[at]! - before[at]!) +
          up[1]! * (places[at + 1]! - before[at + 1]!) +
          up[2]! * (places[at + 2]! - before[at + 2]!);
        if (k < own) least = Math.min(least, ways[k]!);
        else most = Math.max(most, ways[k]!);
      }
      const closes: number = most - least;
      worst = Math.max(worst, closes / gap);
      if (pass === PASSES) continue;
      const limit: number = 2 * SHARE * gap;
      if (closes <= limit) continue;
      const firsts: boolean = still === 0 ||
        points.some((point, k) => k < own && lightness[point] === 0);
      const others: boolean = still === 1 ||
        points.some((point, k) => k >= own && lightness[point] === 0);
      if (!firsts && !others) {
        // Momentum- and angular-momentum-conserving, passive barycentric projection for all-free pairs.
        let relClosing: number = 0;
        let effLight: number = 0;
        for (let k: number = 0; k < points.length; ++k) {
          const sh: number = shares[k]!;
          relClosing -= sh * ways[k]!;
          effLight += lightness[points[k]!]! * sh * sh;
        }
        if (relClosing > limit && effLight > 0) {
          const impulse: number = (relClosing - limit) / effLight;
          for (let k: number = 0; k < points.length; ++k) {
            const point: number = points[k]!;
            const more: number = lightness[point]! * shares[k]! * impulse;
            if (more === 0) continue;
            changed = true;
            const p3: number = 3 * point;
            places[p3]! += more * up[0]!;
            places[p3 + 1]! += more * up[1]!;
            places[p3 + 2]! += more * up[2]!;
            ways[k]! += more;
            const absMore: number = Math.abs(more);
            if (absMore > cut) cut = absMore;
          }
          least = Infinity;
          most = -Infinity;
          for (let k: number = 0; k < points.length; ++k) {
            if (k < own) least = Math.min(least, ways[k]!);
            else most = Math.max(most, ways[k]!);
          }
          if (most - least <= limit) continue;
        }
      }
      const mean: number = firsts && !others
        ? least + SHARE * gap
        : others && !firsts
          ? most - SHARE * gap
          : (least + most) / 2;
      for (let k: number = 0; k < points.length; ++k) {
        const point: number = points[k]!;
        if (lightness[point] === 0 || still === (k < own ? 0 : 1)) continue;
        const more: number = k < own
          ? Math.max(0, mean - SHARE * gap - ways[k]!)
          : Math.min(0, mean + SHARE * gap - ways[k]!);
        if (more === 0) continue;
        changed = true;
        for (let axis: number = 0; axis < 3; ++axis)
          places[3 * point + axis]! += more * up[axis]!;
        cut = Math.max(cut, Math.abs(more));
      }
    }
    // Only a pass with no corrections measured every pair at the final positions.
    if (!changed) break;
  }
  return { closes: worst, cut };
}

/** Passes over all gaps. What the last one leaves shows in the way. */
const PASSES: number = 3;
