import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IToolWork {
  /**
   * The tool's unit line toward its working point, world frame.
   */
  axis: IAutoMovieVector3;

  /**
   * The grip's place, world metres.
   */
  grip: IAutoMovieVector3;

  /**
   * The hand's rotation, world frame.
   */
  rotation: IAutoMovieQuaternion;
}
