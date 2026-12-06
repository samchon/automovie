import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

/**
 * A joint's record at a rotation, read in the chart its range prefers and
 * clamped into that range.
 */
export function prepareClampPreparedJoint(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): (rotation: IAutoMovieQuaternion) => IAutoMovieJointPose {
  const axes: IAutoMovieJointAxes | undefined =
    body.poseResolution.jointAxes[bone];
  const rest: IAutoMovieRestFrame | undefined =
    AutoMovieEngineHumanoidRestFrame[bone];
  const domain: IAutoMovieJointRotationDomain = {
    bone,
    constraint: AutoMovieEngineKinematics.getConstraint(
      bone,
      body.bones[AutoMovieEngineBoneIndex[bone]]!.constraint,
    ),
  };
  const decompose: ReturnType<
    typeof AutoMovieEngineKinematics.prepareDecomposeJointRotation
  > = AutoMovieEngineKinematics.prepareDecomposeJointRotation(
    axes,
    rest,
    domain,
  );
  return (rotation: IAutoMovieQuaternion): IAutoMovieJointPose => {
    const angles: IAutoMovieResolvedJointAngles = decompose(rotation);
    return body.projection.values(
      bone,
      angles.flexion,
      angles.abduction,
      angles.twist,
    );
  };
}
