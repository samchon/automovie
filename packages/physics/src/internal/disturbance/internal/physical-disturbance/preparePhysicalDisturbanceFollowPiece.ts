import type { PhysicalDisturbanceFollow } from "../../physics/dynamics/PhysicalDisturbanceFollow";
import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";
import { preparePhysicalDisturbanceFormCapture } from "./preparePhysicalDisturbanceFormCapture";
import { preparePhysicalDisturbanceFormCenter } from "./preparePhysicalDisturbanceFormCenter";

export function preparePhysicalDisturbanceFollowPiece(
  piece: PhysicalDisturbanceForm.IPiece,
  omega: number,
): PhysicalDisturbanceFollow.IPreparedPiece {
  return {
    ...piece,
    capture: preparePhysicalDisturbanceFormCapture(piece, omega),
    center: preparePhysicalDisturbanceFormCenter(piece, omega),
  };
}
