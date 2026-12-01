import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * The posture read with a joint's angles written over it.
 */
export function writePreparedJoint(
  posture: IAutoMovieMotionHumanPosture,
  bone: AutoMovieHumanoidBone,
  flexion: number,
  abduction: number,
  twist: number,
): IAutoMovieMotionHumanPosture {
  return {
    ...posture,
    joints: { ...posture.joints, [bone]: [flexion, abduction, twist] },
  };
}
