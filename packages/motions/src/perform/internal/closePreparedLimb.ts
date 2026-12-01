import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePrepareChainConstants,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "./IPreparedLimbGoal";
import type { IPreparedLimbJoints } from "./IPreparedLimbJoints";
import { clampPreparedJoint } from "./clampPreparedJoint";
import {
  preparedLimbGeometry,
  preparedLimbMiddle,
} from "./preparedLimbGeometry";

/*
 * The joint records that put a limb's end on its goal, in closed form: the mid
 * joint's angle by the law of cosines, the root aimed at the target and turned
 * by the swivel about the line to it, the end turned to the goal's rotation
 * (Tolani, Goswami and Badler 2000, sections 3.2.3 and 3.2.4), each clamped
 * into the body's range. A target beyond the limb is approached along its
 * line; one on the limb's root leaves the limb straight.
 * Parameter body: The performer's body.
 * Parameter limb: The limb.
 * Parameter parent: The world frame of the bone the limb hangs from.
 * Parameter goal: The goal.
 */
export function closePreparedLimb(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  parent: IAutoMovieRigidTransform,
  goal: IPreparedLimbGoal,
): IPreparedLimbJoints {
  const constants: IAutoMoviePrepareChainConstants.IConstants =
    body.chains[limb]!;
  const twist: number = goal.twist * DEGREES;
  const chain: IAutoMovieHingedChainGeometry = preparedLimbGeometry(
    body,
    constants,
    parent,
    goal.position,
    twist,
  );
  const posed: IAutoMovieHingedArmSwivel.IPoseResultShape = pose(
    chain,
    (limb.startsWith("left") ? -goal.swivel : goal.swivel) * DEGREES,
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
  const rest: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    preparedLimbMiddle(
      body,
      constants,
      chain.upper.worldRotation,
      upper,
      lower,
    ),
    constants.effectorBaseRotation,
  );
  return {
    upper,
    lower,
    end: clampPreparedJoint(
      body,
      constants.chain.effector,
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(rest),
        goal.rotation,
      ),
    ),
  };
}

/*
 * The limb's root and mid rotations at a swivel, on the bend branch that comes
 * nearest the target inside the hinge's range; at rest for a target on its
 * root.
 */
function pose(
  chain: IAutoMovieHingedChainGeometry,
  swivel: number,
): IAutoMovieHingedArmSwivel.IPoseResultShape {
  const stops: readonly IAutoMovieHingedArmSwivel.IStop[] | null =
    AutoMovieEngineHingedArmSwivel.branches(chain);
  if (stops === null)
    return {
      upper: AutoMovieEngineQuaternion.identity(),
      lower: AutoMovieEngineQuaternion.identity(),
    };
  const nearest: IAutoMovieHingedArmSwivel.IStop = stops.reduce(
    (
      best: IAutoMovieHingedArmSwivel.IStop,
      next: IAutoMovieHingedArmSwivel.IStop,
    ): IAutoMovieHingedArmSwivel.IStop =>
      next.shortfall < best.shortfall ? next : best,
  );
  return AutoMovieEngineHingedArmSwivel.pose(chain, nearest.theta)(swivel);
}

/*
 * Degrees per radian.
 */
const DEGREES: number = 180 / Math.PI;
