import type { IAutoMovieVector3 } from "@automovie/interface";

export interface ICollisionWitness {
  readonly success: true;
  readonly type: "witness";
  readonly point: IAutoMovieVector3;
  readonly separation: number;

  /** Metres of line along which the surfaces cross, when one of them is open. */
  readonly cut?: number;
}
