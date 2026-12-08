import type { IAutoMovieMotionHumanResolveHumanPosture } from "@automovie/interface";

/**
 * The fits a swing's frame continues: each limb's seed at the frame fitted
 * before it; none before the first.
 */
export type Fitted =
  | IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"]
  | undefined;
