import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** The `entry` of `IAim`. */
export interface IAimEntry {
  posture: Pick<IAutoMovieMotionHumanPosture, "root">;
}
