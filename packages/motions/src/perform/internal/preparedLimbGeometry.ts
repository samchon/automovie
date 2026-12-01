import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieHingedChainGeometry,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePrepareChainConstants,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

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
  const ends: readonly number[] =
    flexion === null || flexion === undefined
      ? []
      : [
          preparedLimbHinge(body, constants, flexion.min),
          preparedLimbHinge(body, constants, flexion.max),
        ];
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
    ...(ends.length === 0
      ? {}
      : { range: { min: Math.min(...ends), max: Math.max(...ends) } }),
  };
}

/*
 * The turn about a limb's hinge that a clinical flexion makes, radians.
 */
export function preparedLimbHinge(
  body: IAutoMovieMotionHumanBody,
  constants: IAutoMoviePrepareChainConstants.IConstants,
  flexion: number,
): number {
  const q: IAutoMovieQuaternion = body.poseResolution.joint({
    bone: constants.chain.lower,
    flexion,
    abduction: null,
    twist: null,
  });
  return (
    2 *
    Math.atan2(
      q.x * constants.hinge.x +
        q.y * constants.hinge.y +
        q.z * constants.hinge.z,
      q.w,
    )
  );
}

/*
 * The mid bone's world rotation below the limb's root, whose own rotation is
 * left out of `root`.
 */
export function preparedLimbMiddle(
  body: IAutoMovieMotionHumanBody,
  constants: IAutoMoviePrepareChainConstants.IConstants,
  root: IAutoMovieQuaternion,
  upper: IAutoMovieJointPose,
  lower: IAutoMovieJointPose,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(
        root,
        body.poseResolution.joint(upper),
      ),
      constants.lowerRotation,
    ),
    body.poseResolution.joint(lower),
  );
}
