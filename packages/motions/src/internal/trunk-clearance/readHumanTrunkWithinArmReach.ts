import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

/**
 * The shoulder-to-hand distance a margin lets the arm use, metres: a share of
 * the arm's length, or the reach at the elbow's least flexion by the law of
 * cosines.
 */
export function readHumanTrunkWithinArmReach(
  context: IAutoMovieMotionHumanActionContext,
  margin: NonNullable<IAutoMovieMotionHumanEffectorGoal["margin"]>,
): number {
  const upper: number = context.body.measure.upperArm;
  const fore: number = context.body.measure.forearm;
  if (margin.type === "share") return margin.share * (upper + fore);
  // The elbow's flexion θ leaves the shoulder and wrist sqrt(u² + f² +
  // 2uf cos θ) apart: the whole arm at θ = 0.
  const flexion: number = (margin.least * Math.PI) / 180;
  return Math.sqrt(
    upper * upper + fore * fore + 2 * upper * fore * Math.cos(flexion),
  );
}
