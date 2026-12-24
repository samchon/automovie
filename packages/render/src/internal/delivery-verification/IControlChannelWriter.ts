import type { IAutoMovieControlRecord } from "@automovie/interface";

import type { IControlChannelReport } from "./IControlChannelReport";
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

  /** What the page reported of each pass so far, parallel to `passes`. */
  readonly reports: IControlChannelReport[];
}
