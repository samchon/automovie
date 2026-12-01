import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePrepareChainConstants,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "./IPreparedLimbGoal";
import type { IPreparedLimbJoints } from "./IPreparedLimbJoints";
import { clampPreparedJoint } from "./clampPreparedJoint";
import { posePreparedLimb } from "./posePreparedLimb";
import { preparedLimbGeometry } from "./preparedLimbGeometry";
import { preparedLimbMiddle } from "./preparedLimbMiddle";

/*
 * The joint records that put a limb's end on its goal, in closed form: the mid
 * joint's angle by the law of cosines, the root aimed at the target and turned
 * by the swivel about the line to it, the end turned to the goal's rotation
 * (Tolani, Goswami and Badler 2000, sections 3.2.3 and 3.2.4), each clamped
 * into the body's range. A target beyond the limb is approached along its
 * line; one on the limb's root leaves the limb straight. `parent` is the world
 * frame of the bone the limb hangs from. A left limb's swivel turns as its
 * mirror image does.
 */
export function closePreparedLimb(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  parent: IAutoMovieRigidTransform,
  goal: IPreparedLimbGoal,
): IPreparedLimbJoints {
  const constants: IAutoMoviePrepareChainConstants.IConstants =
    body.chains[limb]!;
  const twist: number = (goal.twist * 180) / Math.PI;
  const swivel: number = (goal.swivel * 180) / Math.PI;
  const chain: IAutoMovieHingedChainGeometry = preparedLimbGeometry(
    body,
    constants,
    parent,
    goal.position,
    twist,
  );
  const posed: IAutoMovieHingedArmSwivel.IPoseResultShape = posePreparedLimb(
    chain,
    limb === "leftArm" || limb === "leftLeg" ? -swivel : swivel,
    goal.branch,
  );
  const upper: IAutoMovieJointPose = clampPreparedJoint(
    body,
    constants.chain.upper,
    posed.upper,
  );
  const lower: IAutoMovieJointPose = body.projection.values(
    constants.chain.lower,
    clampPreparedJoint(body, constants.chain.lower, posed.lower).flexion,
    null,
    twist,
  );
  // The end joint hangs from the mid bone as the clamped records pose it.
  return {
    upper,
    lower,
    end: clampPreparedJoint(
      body,
      constants.chain.effector,
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(
          AutoMovieEngineQuaternion.multiply(
            preparedLimbMiddle(
              body,
              constants,
              chain.upper.worldRotation,
              upper,
              lower,
            ),
            constants.effectorBaseRotation,
          ),
        ),
        goal.rotation,
      ),
    ),
  };
}
