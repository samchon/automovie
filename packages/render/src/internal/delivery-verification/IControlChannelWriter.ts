import type {
  IAutoMovieControlRecord,
  IAutoMovieLandmarkSet,
  IAutoMovieSemanticMask,
} from "@automovie/interface";

import type { IControlChannelWriterProps } from "./IControlChannelWriterProps";

/**
 * A render's control channels being written frame by frame: what
 * `controls/record.json` will list of them, per pass its frames so far and the
 * mask palette its convention is taken from.
 *
 * {@link createControlChannelWriter} opens one, {@link writeControlChannelFrame}
 * adds each frame in index order and {@link finishControlChannels} reads the
 * channels.
 */
export interface IControlChannelWriter extends Readonly<IControlChannelWriterProps> {
  /**
   * Each pass's frames so far, parallel to `passes`.
   */
  readonly frames: IAutoMovieControlRecord.IFrame[][];

  /**
   * The mask palette the first mask frame reported, null for colours by
   * name, undefined before any mask frame.
   */
  mask: IAutoMovieSemanticMask | null | undefined;

  /**
   * The subject's landmark set the pose pass drew, undefined without one or
   * before any frame.
   */
  landmarkSet: IAutoMovieLandmarkSet | undefined;

  /**
   * Paths of the bodies each pass had no picture of so far, parallel to
   * `passes`.
   */
  readonly undrawn: ReadonlySet<string>[];
}
