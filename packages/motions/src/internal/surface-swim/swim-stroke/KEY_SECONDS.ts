import type { IAutoMovieMotionHumanSwimStroke } from "@automovie/interface";

/** Seconds between each stroke's keys at the reference tempo. */
export const KEY_SECONDS: Readonly<
  Record<
    Exclude<IAutoMovieMotionHumanSwimStroke.Name, "butterfly">,
    readonly number[]
  >
> = {
  breaststroke: [0.4, 0.35, 0.3, 0.3],
  backstroke: [0.35, 0.35, 0.35, 0.35],
  float: [2],
};
