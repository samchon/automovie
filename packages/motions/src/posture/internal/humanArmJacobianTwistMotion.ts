import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

import type {
  IHumanArmTrajectoryJacobiansMotion,
} from "./IHumanArmTrajectoryJacobiansMotion";

/*
 * A current segment twist in the convex subproblem's millimetres, borrowing
 * only its angular vector.
 */
function motion(twist: IAutoMovieMotionHumanJacobian.ITwist): IHumanArmTrajectoryJacobiansMotion {
  return {
    origin: AutoMovieEngineVector3.scale(twist.linear, 1000),
    omega: twist.angular,
  };
}

export { motion as humanArmJacobianTwistMotion };
