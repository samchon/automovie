import type { GarmentPoint } from "./GarmentPoint";

/** The point at a distance along a direction. */
export function moveGarmentPoint(
  a: GarmentPoint,
  way: GarmentPoint,
  by: number,
): GarmentPoint {
  return [a[0] + by * way[0], a[1] + by * way[1], a[2] + by * way[2]];
}
