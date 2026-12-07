import type { IAutoMovieVector3 } from "@automovie/interface";

/** A labelled object's path and world bounds. */
export interface IPlaceInspectionLabelsPropsBox {
  path: string;
  min: IAutoMovieVector3;
  max: IAutoMovieVector3;
}
