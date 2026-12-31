import { angleAfter } from "./angleAfter";
import { chordRadius } from "./chordRadius";
import type { IDirection } from "./IDirection";
import type { IRadialPoint } from "./IRadialPoint";

/** Read one radius on a measured polygon. */
export function radiusAt(points: readonly IRadialPoint[], d: IDirection): number {
  const i: number = angleAfter(points, d.angle);
  const a: IRadialPoint = points[i === 0 ? points.length - 1 : i - 1]!;
  const b: IRadialPoint = points[i]!;
  return chordRadius(a, a.radiusMm, b, b.radiusMm, d);
}
