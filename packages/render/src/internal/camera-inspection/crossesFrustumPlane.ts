import type { Box3, Plane, Vector3 } from "three";

import { boxCornerAlong } from "./boxCornerAlong";
import { inspectionPlaneRoundingSlack } from "./inspectionPlaneRoundingSlack";

/**
 * Whether a box reaches past a frustum plane: its corner farthest along the
 * plane's outward side, the one with the least signed distance, lies outside by
 * more than 32 ulps of the arithmetic that places it.
 *
 * A three.js frustum plane's normal points into the frustum, so a point is
 * outside where `normal · p + constant < 0`. The slack keeps a corner lying on
 * the plane, which rounds by a few ulps, from counting as a crossing. The camera
 * inspection's framing grade and the frame edge measure test the same way.
 *
 * @param box World-space bounds.
 * @param plane Frustum plane with an inward normal.
 * @returns `true` when part of the box lies outside the plane.
 */
export function crossesFrustumPlane(box: Box3, plane: Plane): boolean {
  const corner: Vector3 = boxCornerAlong(box, plane, "outward");
  return (
    plane.distanceToPoint(corner) < -inspectionPlaneRoundingSlack(plane, corner)
  );
}
