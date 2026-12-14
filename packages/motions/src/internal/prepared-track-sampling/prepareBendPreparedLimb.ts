import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";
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
import { posePreparedLimb } from "./posePreparedLimb";
import { prepareClampPreparedJoint } from "./prepareClampPreparedJoint";
import { preparePreparedLimbGeometry } from "./preparePreparedLimbGeometry";

/**
 * The target point, twist and swivel determine the proximal rotations.
 * Bind a fixed twist in degrees once. A reader stopping at the upper bone
 * needs the hinge geometry, but no clinical projection of the lower bone.
 */
export function prepareBendPreparedLimb<
  Goal extends Pick<IPreparedLimbGoal, "position" | "swivel" | "twist">,
  Result,
>(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  preferredTwist: number,
  withLower: boolean,
  finish: (
    goal: Goal,
    frame: IAutoMovieQuaternion,
    upper: IAutoMovieJointPose,
    lower: IAutoMovieJointPose | undefined,
  ) => Result,
): (parent: IAutoMovieRigidTransform, goal: Goal) => Result {
  const constants: IAutoMoviePrepareChainConstants.IConstants = body.chains[limb]!;
  const { chain }: IAutoMoviePrepareChainConstants.IConstants = constants;
  const left: boolean = limb === "leftArm" || limb === "leftLeg";
  const geometry: ReturnType<typeof preparePreparedLimbGeometry> =
    preparePreparedLimbGeometry(body, constants, preferredTwist);
  const clampUpper: (rotation: IAutoMovieQuaternion) => IAutoMovieJointPose =
    prepareClampPreparedJoint(body, chain.upper);
  const clampLower: ReturnType<typeof prepareClampPreparedJoint> | undefined =
    withLower ? prepareClampPreparedJoint(body, chain.lower) : undefined;
  const projectValues: IAutoMovieMotionHumanBody["projection"]["values"] =
    body.projection.values;
  const prepared: ReturnType<typeof AutoMovieEngineHingedArmSwivel.prepare> =
    AutoMovieEngineHingedArmSwivel.prepare(geometry.reference);
  return (
    parent: IAutoMovieRigidTransform,
    goal: Goal,
  ): Result => {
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
      Object.is(twist, preferredTwist) ? prepared : undefined,
    );
    const upper: IAutoMovieJointPose = clampUpper(posed.upper);
    if (clampLower === undefined)
      return finish(goal, hinged.upper.worldRotation, upper, undefined);
    const lower: IAutoMovieJointPose = projectValues(
      chain.lower,
      clampLower(posed.lower).flexion,
      null,
      twist,
    );
    return finish(goal, hinged.upper.worldRotation, upper, lower);
  };
}
