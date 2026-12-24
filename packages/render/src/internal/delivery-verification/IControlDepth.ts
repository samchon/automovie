import type {
  IAutoMovieControlRecordDepthRange,
  IAutoMovieDepthRange,
} from "@automovie/interface";

/** The metric normalization a depth channel is drawn with, frame by frame. */
export interface IControlDepth {
  /** The law of every range. */
  readonly law: IAutoMovieDepthRange["law"];

  /** The ranges in frame order, as the channel's record lists them. */
  readonly ranges: readonly IAutoMovieControlRecordDepthRange[];
}
