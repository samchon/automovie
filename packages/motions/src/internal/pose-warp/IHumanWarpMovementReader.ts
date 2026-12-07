import type { IAutoMovieVector3 } from "@automovie/interface";

/** The authored point at a second and the whole translation, warped. */
export type IHumanWarpMovementReader = (
  now: IAutoMovieVector3,
  translation: IAutoMovieVector3,
  t: number,
) => IAutoMovieVector3;
