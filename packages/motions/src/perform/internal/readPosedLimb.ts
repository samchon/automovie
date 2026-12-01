import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanBody,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "./IPreparedLimbGoal";
import { findPreparedJoint } from "./findPreparedJoint";
import { readPreparedLimb } from "./readPreparedLimb";

/*
 * The goal a displayed limb closes to, so it can be held where it stands.
 * `parent` is the world frame of the bone the limb hangs from in the pose.
 */
export function readPosedLimb(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  parent: IAutoMovieRigidTransform,
  pose: IAutoMoviePose,
): IPreparedLimbGoal {
  const chain: IAutoMoviePlantChain = body.chains[limb]!.chain;
  return readPreparedLimb(body, limb, parent, {
    upper: findPreparedJoint(pose, chain.upper),
    lower: findPreparedJoint(pose, chain.lower),
    end: findPreparedJoint(pose, chain.effector),
  });
}
