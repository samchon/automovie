import { Plane, Vector3 } from "three";

import { inspectionPlaneRoundingSlack } from "./inspectionPlaneRoundingSlack";

/**
 * Whether a polygon vertex lies outside a side plane beyond the arithmetic and
 * skin slack.
 */
export function leaves(
  polygon: readonly Vector3[],
  count: number,
  sides: readonly Plane[],
  slack: number,
): boolean {
  for (let k: number = 0; k < count; ++k)
    for (const plane of sides)
      if (
        plane.distanceToPoint(polygon[k]!) <
        -(slack + inspectionPlaneRoundingSlack(plane, polygon[k]!))
      )
        return true;
  return false;
}
