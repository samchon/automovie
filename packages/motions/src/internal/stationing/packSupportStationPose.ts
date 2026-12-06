import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * Pack a knot as the sampled curve's vector: the root, the trunk angles, then
 * each bone's three angles in the skeleton's order.
 *
 * A resolved limb can append its fitted joints in a different record order,
 * so each joint is read by its bone; a bone the pose leaves unset reads zero.
 *
 * @param bones The skeleton's bones, in order.
 * @param posture The knot's posture, read for its root and trunk.
 * @param pose The knot's resolved pose, read for its joints.
 * @returns The packed values.
 */
export function packSupportStationPose(
  bones: readonly AutoMovieHumanoidBone[],
  posture: IAutoMovieMotionHumanPosture,
  pose: IAutoMoviePose,
): number[] {
  const byBone: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> =
    new Map(pose.joints.map((joint) => [joint.bone, joint]));
  return [
    posture.root.x, posture.root.y, posture.root.z,
    posture.yaw, posture.pitch, posture.roll,
    ...bones.flatMap((bone) => {
      const joint = byBone.get(bone);
      return [joint?.flexion ?? 0, joint?.abduction ?? 0, joint?.twist ?? 0];
    }),
  ];
}
