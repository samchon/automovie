import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

/*
 * A body's rootless pose holding a posture's clinical joint degrees.
 * Parameter body: The body whose skeleton the pose names.
 * Parameter joints: Each bone's flexion, abduction and twist, degrees.
 * Returns: The pose.
 */
export function poseHumanJoints(
  body: IAutoMovieMotionHumanBody,
  joints: IAutoMovieMotionHumanPosture["joints"],
): IAutoMoviePose {
  return {
    skeleton: body.skeleton.id,
    root: null,
    joints: (Object.keys(joints) as AutoMovieHumanoidBone[]).map(
      (bone: AutoMovieHumanoidBone): IAutoMovieJointPose => {
        const [flexion, abduction, twist] = joints[bone]!;
        return { bone, flexion, abduction, twist };
      },
    ),
  };
}
