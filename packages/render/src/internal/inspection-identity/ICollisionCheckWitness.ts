import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A collision check's witness: when and between which samples two parts met.
 */
export interface ICollisionCheckWitness {
  kind: "witness";
  seconds: number;
  from: number;
  to: number;
  point: IAutoMovieVector3;
  separation: number;
}
