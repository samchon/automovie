import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHingedChainGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMoviePrepareChainConstants,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "./IPreparedLimbGoal";
import type { IPreparedLimbJoints } from "./IPreparedLimbJoints";
import {
  preparedLimbGeometry,
  preparedLimbHinge,
  preparedLimbMiddle,
} from "./preparedLimbGeometry";

/*
 * The goal a posed limb closes to: `closePreparedLimb`'s inverse for joints in
 * range, so a limb held where it stands needs no fit.
 * Parameter body: The performer's body.
 * Parameter limb: The limb.
 * Parameter parent: The world frame of the bone the limb hangs from.
 * Parameter joints: The limb's records.
 */
export function readPreparedLimb(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  parent: IAutoMovieRigidTransform,
  joints: IPreparedLimbJoints,
): IPreparedLimbGoal {
  const constants: IAutoMoviePrepareChainConstants.IConstants =
    body.chains[limb]!;
  const twist: number = joints.lower.twist ?? 0;
  const { upper: root }: IAutoMovieHingedChainGeometry = preparedLimbGeometry(
    body,
    constants,
    parent,
    parent.position,
    twist,
  );
  const upper: IAutoMovieQuaternion = body.poseResolution.joint(joints.upper);
  const mid: IAutoMovieQuaternion = preparedLimbMiddle(
    body,
    constants,
    root.worldRotation,
    joints.upper,
    joints.lower,
  );
  const position: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      root.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(root.worldRotation, upper),
        constants.lowerOffset,
      ),
    ),
    AutoMovieEngineQuaternion.rotateVector(mid, constants.effectorOffset),
  );
  const swivel: number =
    (AutoMovieEngineHingedArmSwivel.read(
      preparedLimbGeometry(body, constants, parent, position, twist),
      upper,
      preparedLimbHinge(body, constants, joints.lower.flexion ?? 0),
    ) *
      Math.PI) /
    180;
  return {
    position,
    rotation: AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(mid, constants.effectorBaseRotation),
      body.poseResolution.joint(joints.end),
    ),
    swivel: limb.startsWith("left") ? -swivel : swivel,
    twist: (twist * Math.PI) / 180,
  };
}
