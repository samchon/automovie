import type { Box3, Plane, Vector3 } from "three";

import { boxCornerAlong } from "./boxCornerAlong";
import { inspectionPlaneRoundingSlack } from "./inspectionPlaneRoundingSlack";

/**
 * Tests the most inward corner with slack scaled to distance arithmetic.
 */
export function outsidePlane(box: Box3, plane: Plane): boolean {
  const corner: Vector3 = boxCornerAlong(box, plane, "inward");
  return (
    plane.distanceToPoint(corner) < -inspectionPlaneRoundingSlack(plane, corner)
  );
}
