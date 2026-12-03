import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  IHumanArmTrajectoryJacobiansMotion,
} from "./IHumanArmTrajectoryJacobiansMotion";
import {
  humanArmJacobianTwistMotion as motion,
} from "./humanArmJacobianTwistMotion";

/*
 * A point's motion in millimetres at its offset from its segment's origin. Each
 * component keeps the origin + cross-component * 1000 grouping; only the fresh
 * cross product is written before return.
 */
function preparePointMotion(
  offset: IAutoMovieVector3,
): (motion: IHumanArmTrajectoryJacobiansMotion) => IAutoMovieVector3 {
  return (motion: IHumanArmTrajectoryJacobiansMotion): IAutoMovieVector3 => {
    const out: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      motion.omega,
      offset,
    );
    out.x = motion.origin.x + out.x * 1000;
    out.y = motion.origin.y + out.y * 1000;
    out.z = motion.origin.z + out.z * 1000;
    return out;
  };
}

export { preparePointMotion as prepareHumanArmJacobianPointMotion };
