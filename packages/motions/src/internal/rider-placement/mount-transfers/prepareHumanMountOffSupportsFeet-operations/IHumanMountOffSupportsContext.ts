import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/**
 * The source pose and named material readers of the dismount.
 */
export type IHumanMountOffSupportsContext = Pick<
  IAutoMovieMotionHumanActionContext,
  "body" | "entry" | "prop" | "offset"
>;
