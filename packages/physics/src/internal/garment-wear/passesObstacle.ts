import type { GarmentPoint } from "./GarmentPoint";
import type { IGarmentDistance } from "./IGarmentDistance";

/**
 * Read whether the straight way between two places goes through something, or
 * enters the contact clearance band around a raised obstacle.
 *
 * For non-negative margins, certify the entire chord with 1-Lipschitz clearance
 * balls from both ends and midpoint subdivision, returning `true` conservatively
 * whenever any point enters `< margin`, cannot make floating-point progress, or
 * exceeds the query bound without certifying the whole chord. For strictly
 * negative margins (omitted per-surface clearance with positive `near`), march
 * by at least `near` so penetrations up to `near` pass beside the surface.
 *
 * @param surfaces What stands in the way.
 * @param near Metres that count as nothing, and the step floor for legacy negative margins.
 * @param clearances Optional per-surface minimum signed distance from each unraised surface that the chord must keep (metres). Absent entries default to `-near`.
 * @reference [Hart](https://doi.org/10.1007/s003710050084): sphere tracing, a ray that goes on by the distance to a surface
 */
export function passesObstacle(
  surfaces: readonly IGarmentDistance[],
  from: GarmentPoint,
  to: GarmentPoint,
  near: number,
  clearances?: readonly number[],
): boolean {
  const [x, y, z]: readonly number[] = [
    to[0] - from[0],
    to[1] - from[1],
    to[2] - from[2],
  ];
  const length: number = Math.sqrt(x! * x! + y! * y! + z! * z!);
  if (!(length >= 0)) return true;
  const reach: number = Math.max(
    length,
    Math.abs(from[0]),
    Math.abs(from[1]),
    Math.abs(from[2]),
    Math.abs(to[0]),
    Math.abs(to[1]),
    Math.abs(to[2]),
  );
  return surfaces.some((read: IGarmentDistance, index: number): boolean => {
    const margin: number = clearances?.[index] ?? -near;
    const sample = (at: number): number => {
      const share: number = length > 0 ? at / length : 0;
      return read([
        from[0] + share * x!,
        from[1] + share * y!,
        from[2] + share * z!,
      ]).gap;
    };
    if (margin >= 0) {
      const pad = (gap: number): number =>
        16 * Number.EPSILON * Math.max(reach, margin, Math.abs(gap));
      const startGap: number = sample(0);
      if (!(startGap >= margin)) return true;
      if (length === 0) return false;
      const startSafe: number = startGap - margin - pad(startGap);
      if (startSafe >= length) return false;
      const endGap: number = sample(length);
      if (!(endGap >= margin)) return true;
      const endSafe: number = endGap - margin - pad(endGap);
      const firstLo: number = startSafe > 0 ? startSafe : 0;
      const firstHi: number = endSafe > 0 ? length - endSafe : length;
      if (firstLo >= firstHi) return false;
      // Push the larger sub-interval first so the smaller bracket resolves first.
      const stack: number[] = [firstLo, firstHi];
      let queries: number = 2;
      while (stack.length > 0) {
        const hi: number = stack.pop()!;
        const lo: number = stack.pop()!;
        if (lo >= hi) continue;
        const mid: number = lo + (hi - lo) * 0.5;
        if (mid <= lo || mid >= hi || queries >= MAX_CLEARANCE_QUERIES)
          return true;
        const gap: number = sample(mid);
        ++queries;
        if (!(gap >= margin)) return true;
        const safe: number = gap - margin - pad(gap);
        if (!(safe > 0)) return true;
        const leftHi: number = mid - safe;
        const rightLo: number = mid + safe;
        const hasLeft: boolean = leftHi > lo;
        const hasRight: boolean = rightLo < hi;
        if ((hasLeft && leftHi >= hi) || (hasRight && rightLo <= lo))
          return true;
        if (hasLeft && hasRight) {
          if (leftHi - lo >= hi - rightLo)
            stack.push(lo, leftHi, rightLo, hi);
          else
            stack.push(rightLo, hi, lo, leftHi);
        } else if (hasLeft) {
          stack.push(lo, leftHi);
        } else if (hasRight) {
          stack.push(rightLo, hi);
        }
      }
      return false;
    }
    const minStep: number = near > 0 ? near : 1e-6;
    for (let gone: number = 0;;) {
      const gap: number = sample(gone);
      if (!(gap >= margin)) return true;
      if (gone >= length || gap >= length - gone) return false;
      const next: number = gone + Math.max(gap, minStep);
      if (!(next > gone)) return true;
      gone = next > length ? length : next;
    }
  });
}

/** Maximum distance queries per surface to certify a non-negative clearance chord before conservatively rejecting. */
const MAX_CLEARANCE_QUERIES: number = 1024;
