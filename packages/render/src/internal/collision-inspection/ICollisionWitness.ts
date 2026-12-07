import type { IAutoMovieVector3 } from "@automovie/interface";

export interface ICollisionWitness {
  readonly success: true;
  readonly type: "witness";
  readonly point: IAutoMovieVector3;
  readonly separation: number;
}
