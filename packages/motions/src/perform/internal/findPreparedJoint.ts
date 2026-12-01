import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
} from "@automovie/interface";

/*
 * A pose's record of a bone, clinical zero when it leaves it out.
 */
export function prepareFindPreparedJoint(
  bone: AutoMovieHumanoidBone,
): (pose: IAutoMoviePose) => IAutoMovieJointPose {
  const rest: IAutoMovieJointPose = {
    bone,
    flexion: 0,
    abduction: 0,
    twist: 0,
  };
  return (pose: IAutoMoviePose): IAutoMovieJointPose =>
    pose.joints.find(
      (joint: IAutoMovieJointPose): boolean => joint.bone === bone,
    ) ?? { ...rest };
}
