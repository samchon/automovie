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
import { preparePreparedLimbGeometry } from "./preparePreparedLimbGeometry";
import { preparePreparedLimbHinge } from "./preparePreparedLimbHinge";
import { preparePreparedLimbMiddle } from "./preparePreparedLimbMiddle";

/**
 * The goal a posed limb closes to: `prepareClosePreparedLimb`'s inverse for
 * joints in range, so a limb held where it stands needs no fit. `parent` is the
 * world frame of the bone the limb hangs from.
 */
export function prepareReadPreparedLimb(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (
  parent: IAutoMovieRigidTransform,
  joints: IPreparedLimbJoints,
) => IPreparedLimbGoal {
  const constants: IAutoMoviePrepareChainConstants.IConstants =
    body.chains[limb]!;
  const left: boolean = limb === "leftArm" || limb === "leftLeg";
  const geometry: ReturnType<typeof preparePreparedLimbGeometry> =
    preparePreparedLimbGeometry(body, constants);
  const hinge: (flexion: number) => number = preparePreparedLimbHinge(
    body,
    constants,
  );
  const middle: ReturnType<typeof preparePreparedLimbMiddle> =
    preparePreparedLimbMiddle(body, constants);
  return (
    parent: IAutoMovieRigidTransform,
    joints: IPreparedLimbJoints,
  ): IPreparedLimbGoal => {
    const twist: number = joints.lower.twist ?? 0;
    const { upper: root }: IAutoMovieHingedChainGeometry = geometry(
      parent,
      parent.position,
      twist,
    );
    const upper: IAutoMovieQuaternion = body.poseResolution.joint(joints.upper);
    const mid: IAutoMovieQuaternion = middle(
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
    const closed: IAutoMovieHingedChainGeometry = geometry(
      parent,
      position,
      twist,
    );
    const swivel: number =
      (AutoMovieEngineHingedArmSwivel.prepareRead(closed)(
        closed.upper,
        closed.target,
        upper,
        hinge(joints.lower.flexion ?? 0),
      ) *
        Math.PI) /
      180;
    return {
      position,
      rotation: AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(mid, constants.effectorBaseRotation),
        body.poseResolution.joint(joints.end),
      ),
      swivel: left ? -swivel : swivel,
      twist: (twist * Math.PI) / 180,
    };
  };
}
