import type { IAutoMovieMotionHumanSit } from "@automovie/interface";

/**
 * The sit parameters the climb uses.
 */
export type IPlanContext = Pick<IAutoMovieMotionHumanSit.IParams, "hold" | "manner">;
