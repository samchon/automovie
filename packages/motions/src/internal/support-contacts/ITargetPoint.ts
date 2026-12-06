import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A contact's datum on its bone.
 */
export interface ITargetPoint {
  bone: AutoMovieHumanoidBone;
  index: number;
  point: IAutoMovieVector3;
}
