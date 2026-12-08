import type { IAutoMoviePose, IAutoMovieVector3 } from "@automovie/interface";

import type { ISwipeRead } from "./ISwipeRead";

export interface ISwipeKey extends ISwipeRead {
  pose: IAutoMoviePose;
  bend: IAutoMovieVector3;
}
