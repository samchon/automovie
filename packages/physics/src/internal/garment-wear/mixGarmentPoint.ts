import type { GarmentPoint } from "./GarmentPoint";

/** The point at a share of the way between two. */
export function mixGarmentPoint(
  a: GarmentPoint,
  b: GarmentPoint,
  t: number,
): GarmentPoint {
  return [
    a[0] + t * (b[0] - a[0]),
    a[1] + t * (b[1] - a[1]),
    a[2] + t * (b[2] - a[2]),
  ];
}
