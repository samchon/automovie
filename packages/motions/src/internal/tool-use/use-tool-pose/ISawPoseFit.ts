import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The bend and score for a wrist goal on the fixed entry trunk. */
export interface ISawPoseFit {
  point: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  bend: IAutoMovieVector3;
  strain: number;
}
