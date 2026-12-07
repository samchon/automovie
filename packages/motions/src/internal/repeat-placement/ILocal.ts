import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A point fixed on the hand: its frame in the end joint's frame of a limb
 * goal.
 */
export interface ILocal {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}
