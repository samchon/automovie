import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieHingedChainGeometry,
  IAutoMovieJointAxes,
  IAutoMovieMotionHumanBody,
  IAutoMoviePrepareChainConstants,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparedLimbHinge } from "./preparedLimbHinge";

/*
 * A limb as a hinged chain toward a target, its mid joint's twist laid on the
 * end's offset where the joint composes it distal of the hinge and on the mid
 * bone's rest where it composes it proximal, so a twist never moves the end.
 */
export function preparedLimbGeometry(
  body: IAutoMovieMotionHumanBody,
  constants: IAutoMoviePrepareChainConstants.IConstants,
  parent: IAutoMovieRigidTransform,
  target: IAutoMovieVector3,
  twist: number,
): IAutoMovieHingedChainGeometry {
  const lower: AutoMovieHumanoidBone = constants.chain.lower;
  const axes: IAutoMovieJointAxes | undefined =
    body.poseResolution.jointAxes[lower];
  const distal: boolean =
    axes?.twistPlacement === "distal" ||
    axes?.rotationOrder === "flexion-abduction-twist";
  const turn: IAutoMovieQuaternion = body.poseResolution.joint({
    bone: lower,
    flexion: null,
    abduction: null,
    twist,
  });
  const root: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.compose(
    parent,
    {
      position: constants.upperTranslation,
      rotation: constants.upperRotation,
    },
  );
  const flexion: IAutoMovieAngleRange | null | undefined =
    constants.lowerDomain.constraint?.flexion;
  const chain: IAutoMovieHingedChainGeometry = {
    upper: { worldPosition: root.position, worldRotation: root.rotation },
    midOffset: constants.lowerOffset,
    midRest: distal
      ? constants.lowerRotation
      : AutoMovieEngineQuaternion.multiply(constants.lowerRotation, turn),
    endOffset: distal
      ? AutoMovieEngineQuaternion.rotateVector(turn, constants.effectorOffset)
      : constants.effectorOffset,
    hinge: constants.hinge,
    target,
  };
  if (flexion === null || flexion === undefined) return chain;
  const least: number = preparedLimbHinge(body, constants, flexion.min);
  const most: number = preparedLimbHinge(body, constants, flexion.max);
  return {
    ...chain,
    range: { min: Math.min(least, most), max: Math.max(least, most) },
  };
}
