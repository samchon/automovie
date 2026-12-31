import type { IAutoMovieVector3 } from "@automovie/interface";

/** Precomputed geometry of contacts that share one plane, one normal, and zero pull. */
export interface ICoplanarContacts {
  readonly normal: IAutoMovieVector3;
  readonly minFriction: number;
  readonly maxFriction: number;
  readonly level: boolean;
}
