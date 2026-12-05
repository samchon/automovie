import type {
  AutoMovieHumanLimb,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "./IPreparedLimbGoal";
import { prepareFindPreparedJoint } from "./prepareFindPreparedJoint";
import { prepareReadPreparedLimb } from "./prepareReadPreparedLimb";

/**
 * The goal a displayed limb closes to, so it can be held where it stands.
 * `parent` is the world frame of the bone the limb hangs from in the pose.
 */
export function prepareReadPosedLimb(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (
  parent: IAutoMovieRigidTransform,
  pose: IAutoMoviePose,
) => IPreparedLimbGoal {
  const chain: IAutoMoviePlantChain = body.chains[limb]!.chain;
  const read: ReturnType<typeof prepareReadPreparedLimb> =
    prepareReadPreparedLimb(body, limb);
  const upper: (pose: IAutoMoviePose) => IAutoMovieJointPose =
    prepareFindPreparedJoint(chain.upper);
  const lower: (pose: IAutoMoviePose) => IAutoMovieJointPose =
    prepareFindPreparedJoint(chain.lower);
  const end: (pose: IAutoMoviePose) => IAutoMovieJointPose =
    prepareFindPreparedJoint(chain.effector);
  return (
    parent: IAutoMovieRigidTransform,
    pose: IAutoMoviePose,
  ): IPreparedLimbGoal =>
    read(parent, { upper: upper(pose), lower: lower(pose), end: end(pose) });
}
