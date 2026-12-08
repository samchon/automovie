import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * What the seat socket's place reads of a body: its rest and its surfaces.
 */
export type IRest = Pick<IAutoMovieMotionHumanBody, "rest" | "surfaces">;
