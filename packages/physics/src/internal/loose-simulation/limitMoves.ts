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
  let previous: number = Infinity;
  /** The way of each point of a pair along its gap. */
  const ways: number[] = [];
  // A pair is read again only after one of its points has moved. Until then its last closing stands.
  const readAt: Int32Array = new Int32Array(close.length);
  const closings: Float64Array = new Float64Array(close.length);
  const movedAt: Map<number, number> = new Map();
  let tick: number = 0;
  for (let pass: number = 0; ; ++pass) {
    // A later pair can undo an earlier correction. While something may have passed and the passes
    // still draw it in, they go on beyond the usual number.
    const corrects: boolean = pass < PASSES || (pass < MOST_PASSES && worst > 1 && worst < previous);
    previous = pass === 0 ? Infinity : worst;
    worst = 0;
    let changed: boolean = false;
    for (let index: number = 0; index < close.length; ++index) {
      const { points, shares, own, up, gap, still } = close[index]!;
      if (pass > 0) {
        let stale: boolean = false;
        for (let k: number = 0; k < points.length && !stale; ++k)
          stale = (movedAt.get(points[k]!) ?? 0) >= readAt[index]!;
        if (!stale) {
          worst = Math.max(worst, closings[index]!);
          continue;
        }
      }
      readAt[index] = ++tick;
      workspace?.work.debit("operations");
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
      closings[index] = closes / gap;
      worst = Math.max(worst, closes / gap);
      if (!corrects) continue;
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
            movedAt.set(point, ++tick);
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
        movedAt.set(point, ++tick);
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

/** Passes that correct in any case. */
const PASSES: number = 3;

/** Most passes that correct, however slowly they draw in. What the last one leaves shows in the way. */
const MOST_PASSES: number = 32;
