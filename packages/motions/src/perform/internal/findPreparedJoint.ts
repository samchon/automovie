import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
} from "@automovie/interface";

/*
 * A pose's record of a bone, clinical zero when it leaves it out.
 */
export function findPreparedJoint(
  pose: IAutoMoviePose,
  bone: AutoMovieHumanoidBone,
): IAutoMovieJointPose {
  return (
    pose.joints.find(
      (joint: IAutoMovieJointPose): boolean => joint.bone === bone,
    ) ?? { bone, flexion: 0, abduction: 0, twist: 0 }
  );
}
