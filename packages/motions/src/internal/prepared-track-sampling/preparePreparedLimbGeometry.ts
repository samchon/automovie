import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHingedChainGeometry,
  IAutoMovieJointAxes,
  IAutoMovieMotionHumanBody,
  IAutoMoviePrepareChainConstants,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { ranged } from "./prepare-prepared-limb-geometry/ranged";

/**
 * A limb as a hinged chain toward a target, its mid joint's twist laid on the
 * end's offset where the joint composes it distal of the hinge and on the mid
 * bone's rest where it composes it proximal, so a twist never moves the end.
 */
export function preparePreparedLimbGeometry(
  body: IAutoMovieMotionHumanBody,
  constants: IAutoMoviePrepareChainConstants.IConstants,
): (
  parent: IAutoMovieRigidTransform,
  target: IAutoMovieVector3,
  twist: number,
) => IAutoMovieHingedChainGeometry {
  const lower: AutoMovieHumanoidBone = constants.chain.lower;
  const axes: IAutoMovieJointAxes | undefined =
    body.poseResolution.jointAxes[lower];
  const distal: boolean =
    axes?.twistPlacement === "distal" ||
    axes?.rotationOrder === "flexion-abduction-twist";
  const upper: IAutoMovieRigidTransform = {
    position: constants.upperTranslation,
    rotation: constants.upperRotation,
  };
  const range: IAutoMovieHingedChainGeometry["range"] = ranged(body, constants);
  return (
    parent: IAutoMovieRigidTransform,
    target: IAutoMovieVector3,
    twist: number,
  ): IAutoMovieHingedChainGeometry => {
    const turn: IAutoMovieQuaternion = body.poseResolution.joint({
      bone: lower,
      flexion: null,
      abduction: null,
      twist,
    });
    const root: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose(parent)(upper);
    return {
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
      ...(range === undefined ? {} : { range }),
    };
  };
}
