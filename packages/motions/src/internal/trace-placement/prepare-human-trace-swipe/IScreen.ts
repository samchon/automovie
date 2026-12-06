import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IScreen {
  first: IAutoMovieVector3;
  last: IAutoMovieVector3;
  distance: number;
  inward: IAutoMovieVector3;
  forward: IAutoMovieVector3;
}
