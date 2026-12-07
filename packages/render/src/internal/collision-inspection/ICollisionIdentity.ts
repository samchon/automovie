import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The placement that identifies a collision part between reads. */
export interface ICollisionIdentity {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}
