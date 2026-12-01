import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

/*
 * A joint's record at a rotation, read in the chart its range prefers and
 * clamped into that range.
 */
export function clampPreparedJoint(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
  rotation: IAutoMovieQuaternion,
): IAutoMovieJointPose {
  const angles: IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematics.decomposeJointRotation(
      rotation,
      body.poseResolution.jointAxes[bone],
      AutoMovieEngineHumanoidRestFrame[bone],
      {
        bone,
        constraint: AutoMovieEngineKinematics.getConstraint(
          bone,
          body.bones[AutoMovieEngineBoneIndex[bone]]!.constraint,
        ),
      },
    );
  return body.projection.values(
    bone,
    angles.flexion,
    angles.abduction,
    angles.twist,
  );
}
