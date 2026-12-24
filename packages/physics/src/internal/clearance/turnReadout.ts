import type { IClearanceReadout } from "./IClearanceReadout";

/** Read the same pair from its other side: both points change places and the direction turns round. */
export function turnReadout(
  { normal, pointA, pointB }: IClearanceReadout,
): void {
  const { x, y, z } = pointA;
  Object.assign(pointA, pointB);
  Object.assign(pointB, { x, y, z });
  normal.x = -normal.x;
  normal.y = -normal.y;
  normal.z = -normal.z;
}
