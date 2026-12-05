import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A mounted hand's exact wrist goal and the axis the fingers follow.
 */
export interface IHumanMountRiderWrist {
  point: IAutoMovieVector3;
  fingers: IAutoMovieVector3;
  /**
   * The material-aligned wrist rotation, if the point came from a rein.
   */
  rotation?: IAutoMovieQuaternion;
  /**
   * The rein's actual palm offset, preserved by the arm fit.
   */
  contact?: IAutoMovieVector3;
}
