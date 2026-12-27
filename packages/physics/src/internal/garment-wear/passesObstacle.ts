import type { GarmentPoint } from "./GarmentPoint";
import type { IGarmentDistance } from "./IGarmentDistance";

/**
 * Read whether the straight way between two places goes through something.
 *
 * Nothing begins nearer than the distance that is read at a place, so the way is walked in such steps.
 *
 * @param surfaces What stands in the way.
 * @param near Metres that count as nothing. A way that lies in a surface by no more than that passes beside it.
 * @reference [Hart](https://doi.org/10.1007/s003710050084): sphere tracing, a ray that goes on by the distance to a surface
 */
export function passesObstacle(
  surfaces: readonly IGarmentDistance[],
  from: GarmentPoint,
  to: GarmentPoint,
  near: number,
): boolean {
  const [x, y, z]: readonly number[] = [
    to[0] - from[0],
    to[1] - from[1],
    to[2] - from[2],
  ];
  const length: number = Math.sqrt(x! * x! + y! * y! + z! * z!);
  return surfaces.some((read: IGarmentDistance): boolean => {
    for (let gone: number = 0; gone <= length;) {
      const share: number = length > 0 ? gone / length : 0;
      const { gap } = read([
        from[0] + share * x!,
        from[1] + share * y!,
        from[2] + share * z!,
      ]);
      if (gap < -near) return true;
      gone += Math.max(gap, near);
    }
    return false;
  });
}
