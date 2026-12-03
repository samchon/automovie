import type { HumanArmTrajectoryBox } from "./HumanArmTrajectoryBox";

/** Start a box for the control points or probes of a collision window. */
export function emptyHumanArmTrajectoryBox(): HumanArmTrajectoryBox {
  return {
    min: { x: Infinity, y: Infinity, z: Infinity },
    max: { x: -Infinity, y: -Infinity, z: -Infinity },
  };
}
