import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One fixed interval's orientation and body rate at each end. */
export interface IFixedTurn {
  start: number;
  end: number;
  from: IAutoMovieQuaternion;
  to: IAutoMovieQuaternion;
  first: IAutoMovieVector3;
  last: IAutoMovieVector3;
}
