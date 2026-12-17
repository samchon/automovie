import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

export type SitPosture = (
  t: number,
  back: number,
) => IAutoMovieMotionHumanPosture;
