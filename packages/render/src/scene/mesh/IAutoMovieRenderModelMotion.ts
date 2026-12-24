import type {
  IAutoMovieMotionInterval,
  IAutoMovieMotionSample,
} from "@automovie/interface";

/** A motion that an instance prepares its skin for before the playback. */
export interface IAutoMovieRenderModelMotion {
  /** The seconds the motion plays, both ends included. */
  readonly interval: IAutoMovieMotionInterval;

  /** Read the performer's sample at one of those seconds. */
  read(second: number): IAutoMovieMotionSample;
}
