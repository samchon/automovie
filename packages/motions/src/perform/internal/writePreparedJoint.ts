import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * Write a joint's angles into the posture read, inside the ranges the motion's
 * limits narrow at the second. Overlapping limits intersect.
 */
export function writePreparedJoint(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  bone: AutoMovieHumanoidBone,
  flexion: number,
  abduction: number,
  twist: number,
): void {
  const written: [number, number, number] = [flexion, abduction, twist];
  for (const limit of props.motion.limits) {
    if (props.seconds < limit.from || limit.to < props.seconds) continue;
    const range: IAutoMovieMotionHumanLimits.IJoint | undefined =
      limit.joints[bone];
    if (range === undefined) continue;
    written[0] = Math.min(
      Math.max(written[0], range.flexion.minimum),
      range.flexion.maximum,
    );
    written[1] = Math.min(
      Math.max(written[1], range.abduction.minimum),
      range.abduction.maximum,
    );
    written[2] = Math.min(
      Math.max(written[2], range.twist.minimum),
      range.twist.maximum,
    );
  }
  posture.joints[bone] = written;
}
