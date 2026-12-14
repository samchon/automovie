import type {
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One foot's motion and its ankle in the leading support frame at double support. */
export interface IBoardStep {
  tracks: IAutoMovieMotionHumanPreparedTrack[];
  ankle: IAutoMovieVector3;
}
