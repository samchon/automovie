import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * The record of `IPropsFinal`'s site.
 */
export type IPropsFinal = {
  pitch: number;
  joints: IAutoMovieMotionHumanPosture["joints"];
};
