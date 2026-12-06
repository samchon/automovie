import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * Read the straight leg's lean opposite a bent thigh.
 *
 * Angles are degrees from vertical. The bent leg's shank stays upright.
 */
export function readWorkoutStraightStanceAngle(
  body: IAutoMovieMotionHumanBody,
  bent: number,
): number {
  const thigh: number = body.measure.thigh;
  const shank: number = body.measure.shank;
  return (
    (Math.acos(
      (thigh * Math.cos((bent * Math.PI) / 180) + shank) / (thigh + shank),
    ) *
      180) /
    Math.PI
  );
}
