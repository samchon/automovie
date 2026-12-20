import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";

/**
 * Sign a user offset's inside part for the side.
 *
 * As `setSymmetricEntryCMPConstantOffsets` l.262-280 (`negateIfLeftSide`).
 */
export function insidePhysicalIcpPlannerCmps(
  side: "left" | "right",
  offset: PhysicalPlanarPolygon.IPoint,
): PhysicalPlanarPolygon.IPoint {
  return { x: offset.x, y: side === "left" ? -offset.y : offset.y };
}
