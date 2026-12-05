import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IRouteLeg {
  to: IAutoMovieVector3;
  via: IAutoMovieVector3[];
}
