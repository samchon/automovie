import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * Read the front hip and knee flexion opposite a straight back leg.
 *
 * Angles are degrees from vertical. The front shank stays upright and both
 * feet meet the floor.
 */
export function readWorkoutSplitStanceAngle(body: IAutoMovieMotionHumanBody, back: number): number {
  const thigh: number = body.measure.thigh;
  const shank: number = body.measure.shank;
  const height: number =
    (thigh + shank) * Math.cos((back * Math.PI) / 180) - shank;
  return (
    (Math.acos(Math.max(0, Math.min(1, height / thigh))) * 180) / Math.PI
  );
}
