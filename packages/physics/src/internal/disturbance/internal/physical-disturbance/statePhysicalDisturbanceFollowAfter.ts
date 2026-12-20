import type { PhysicalDisturbanceFollow } from "../../physics/dynamics/PhysicalDisturbanceFollow";
import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";

/** Read the state a piece leaves; an endless piece keeps `state`. */
export function statePhysicalDisturbanceFollowAfter(
  piece: PhysicalDisturbanceFollow.IPreparedPiece,
  state: PhysicalDisturbanceForm.IState,
): PhysicalDisturbanceForm.IState {
  return piece.end === Infinity
    ? state
    : {
        xi: piece.capture(piece.end).position,
        c: piece.center(piece.end),
      };
}
