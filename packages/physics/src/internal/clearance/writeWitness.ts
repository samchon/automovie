import type { IClearanceReadout } from "./IClearanceReadout";

/**
 * Write both points and the direction of a distance that one corner of A has.
 *
 * @param corner World place of the corner.
 * @param way World unit direction from A to B.
 * @param radius Metres by which A stands out of its corner.
 */
export function writeWitness(
  corner: Float64Array,
  way: Float64Array,
  radius: number,
  distance: number,
  out: IClearanceReadout,
): void {
  const { normal, pointA, pointB } = out;
  out.distance = distance;
  normal.x = way[0]!;
  normal.y = way[1]!;
  normal.z = way[2]!;
  pointA.x = corner[0]! + radius * normal.x;
  pointA.y = corner[1]! + radius * normal.y;
  pointA.z = corner[2]! + radius * normal.z;
  pointB.x = pointA.x + distance * normal.x;
  pointB.y = pointA.y + distance * normal.y;
  pointB.z = pointA.z + distance * normal.z;
}
