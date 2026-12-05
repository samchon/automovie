import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/**
 * The mount's body and named material at its entry on the film clock.
 */
export type MountContext = Pick<
  IAutoMovieMotionHumanActionContext,
  "body" | "prop" | "offset"
>;
