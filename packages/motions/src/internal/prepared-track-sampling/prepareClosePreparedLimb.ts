import { AutoMovieEngineQuaternion } from "@automovie/engine";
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
import { posePreparedLimb } from "./posePreparedLimb";
import { prepareClampPreparedJoint } from "./prepareClampPreparedJoint";
import { preparePreparedLimbGeometry } from "./preparePreparedLimbGeometry";
import { preparePreparedLimbMiddle } from "./preparePreparedLimbMiddle";

/**
 * The joint records that put a limb's end on its goal, in closed form: the mid
 * joint's angle by the law of cosines, the root aimed at the target and turned
 * by the swivel about the line to it, the end turned to the goal's rotation
 * (Tolani, Goswami and Badler 2000, sections 3.2.3 and 3.2.4), each clamped
 * into the body's range. A target beyond the limb is approached along its
 * line; one on the limb's root leaves the limb straight. `parent` is the world
 * frame of the bone the limb hangs from. A left limb's swivel turns as its
 * mirror image does.
 */
export function prepareClosePreparedLimb(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (
  parent: IAutoMovieRigidTransform,
  goal: IPreparedLimbGoal,
) => IPreparedLimbJoints {
  const constants: IAutoMoviePrepareChainConstants.IConstants =
    body.chains[limb]!;
  const { chain, effectorBaseRotation }: IAutoMoviePrepareChainConstants.IConstants =
    constants;
  const left: boolean = limb === "leftArm" || limb === "leftLeg";
  const geometry: ReturnType<typeof preparePreparedLimbGeometry> =
    preparePreparedLimbGeometry(body, constants);
  const middle: ReturnType<typeof preparePreparedLimbMiddle> =
    preparePreparedLimbMiddle(body, constants);
  const clampUpper: (rotation: IAutoMovieQuaternion) => IAutoMovieJointPose =
    prepareClampPreparedJoint(body, chain.upper);
  const clampLower: (rotation: IAutoMovieQuaternion) => IAutoMovieJointPose =
    prepareClampPreparedJoint(body, chain.lower);
  const clampEnd: (rotation: IAutoMovieQuaternion) => IAutoMovieJointPose =
    prepareClampPreparedJoint(body, chain.effector);
  return (
    parent: IAutoMovieRigidTransform,
    goal: IPreparedLimbGoal,
  ): IPreparedLimbJoints => {
    const twist: number = (goal.twist * 180) / Math.PI;
    const swivel: number = (goal.swivel * 180) / Math.PI;
    const hinged: IAutoMovieHingedChainGeometry = geometry(
      parent,
      goal.position,
      twist,
    );
    const posed: IAutoMovieHingedArmSwivel.IPoseResultShape = posePreparedLimb(
      hinged,
      left ? -swivel : swivel,
    );
    const upper: IAutoMovieJointPose = clampUpper(posed.upper);
    const lower: IAutoMovieJointPose = body.projection.values(
      chain.lower,
      clampLower(posed.lower).flexion,
      null,
      twist,
    );
    // The end joint hangs from the mid bone as the clamped records pose it.
    return {
      upper,
      lower,
      end: goal.wrist === undefined
        ? clampEnd(
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.inverse(
                AutoMovieEngineQuaternion.multiply(
                  middle(hinged.upper.worldRotation, upper, lower),
                  effectorBaseRotation,
                ),
              ),
              goal.rotation,
            ),
          )
        : body.projection.values(
            chain.effector,
            goal.wrist.x,
            goal.wrist.y,
            goal.wrist.z,
          ),
    };
  };
}
