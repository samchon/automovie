import type { IAutoMovieVector3 } from "@automovie/interface";

/** A placed collision witness: its point and separation, metres. */
export interface IPlacedCollisionWitness {
  kind: "witness";
  point: IAutoMovieVector3;
  separation: number;
}
