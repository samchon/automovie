import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalIcpPlanner } from "../../physics/solver/PhysicalIcpPlanner";

/** Read the frame a double-support plan's end rides on. */
export function attachedPhysicalDisturbanceForm(
  attachment: PhysicalIcpPlanner.IAttachment,
  middle: PhysicalPlanarPolygon.IFrame,
  soles: PhysicalIcpPlanner.ISoles,
): PhysicalPlanarPolygon.IFrame {
  return attachment === "midFeet"
    ? middle
    : attachment === "left"
      ? soles.left
      : soles.right;
}
