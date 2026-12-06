import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * The joints with the spine and the chest twisted, and the twist they took,
 * degrees.
 */
export interface ITwisted {
  joints: IAutoMovieMotionHumanPosture["joints"];
  turned: number;
}
