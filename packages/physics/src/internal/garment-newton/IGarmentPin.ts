import type { IAutoMovieVector3 } from "@automovie/interface";

/** The place where something holds one particle at the end of a step. */
export interface IGarmentPin {
  readonly particle: number;
  readonly position: IAutoMovieVector3;
}
