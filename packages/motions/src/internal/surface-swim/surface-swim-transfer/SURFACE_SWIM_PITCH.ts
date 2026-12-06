import type { IAutoMovieMotionHumanSwim } from "@automovie/interface";

/** The angle of a stroke's long axis from the upright root, degrees. */
export const SURFACE_SWIM_PITCH: Readonly<
  Record<IAutoMovieMotionHumanSwim.Kind | "distress", number>
> = {
  treadWater: 0,
  frontCrawl: 90,
  breaststroke: 90,
  butterfly: 90,
  backstroke: -90,
  float: -90,
  dogPaddle: 67,
  falter: 52,
  distress: 0,
};
