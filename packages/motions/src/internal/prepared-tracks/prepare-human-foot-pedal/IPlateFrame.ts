import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IPlateFrame {
  point: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  normal: IAutoMovieVector3;
  local(point: IAutoMovieVector3): IAutoMovieVector3;
}
