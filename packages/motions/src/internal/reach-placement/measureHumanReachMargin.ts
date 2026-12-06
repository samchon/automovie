import type { IAutoMovieMotionGoal } from "@automovie/interface";

/**
 * The distance a margin lets a two-segment limb's root and end joint lie
 * apart: a share of the segments' length, or the middle joint flexed at least
 * the least, by the law of cosines.
 */
export function measureHumanReachMargin(
  margin: IAutoMovieMotionGoal.IMargin,
  upper: number,
  lower: number,
): number {
  if (margin.type === "share") return margin.share * (upper + lower);
  const flexion: number = (margin.least * Math.PI) / 180;
  return Math.sqrt(
    upper * upper + lower * lower + 2 * upper * lower * Math.cos(flexion),
  );
}
