import type { AutoMovieHumanSide, AutoMovieHumanoidBone, IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";

/**
 * One displayed effect's fixed wall orientation and actual local footprint.
 */
export interface IEffector {
  side: AutoMovieHumanSide;
  bone: AutoMovieHumanoidBone;
  offset: IAutoMovieVector3;
  point: IAutoMovieVector3;
  outline: readonly IAutoMovieVector3[];
  rotation: IAutoMovieQuaternion;
  bend: IAutoMovieVector3;
}
