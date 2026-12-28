import type { GarmentPoint } from "./GarmentPoint";
import type { IGarmentDistance } from "./IGarmentDistance";

/**
 * Read whether the straight way between two places goes through something, or
 * enters the contact clearance band around a raised obstacle.
 *
 * Nothing begins nearer than the distance that is read at a place, so the way is walked in such steps.
 *
 * @param surfaces What stands in the way.
 * @param near Metres that count as nothing, and the minimum step along the chord. A way that lies in a surface by no more than that passes beside it when no per-surface clearance is stated.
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
  const minStep: number = near > 0 ? near : 1e-6;
  return surfaces.some((read: IGarmentDistance, index: number): boolean => {
    const margin: number = clearances?.[index] ?? -near;
    const shrink: number = margin > 0 ? margin : 0;
    for (let gone: number = 0;;) {
      const share: number = length > 0 ? gone / length : 0;
      const { gap } = read([
        from[0] + share * x!,
        from[1] + share * y!,
        from[2] + share * z!,
      ]);
      if (gap < margin) return true;
      const safe: number = gap - shrink;
      if (gone >= length || safe >= length - gone) return false;
      const next: number = gone + Math.max(safe, minStep);
      gone = next > length ? length : next;
    }
  });
}
