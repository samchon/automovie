import type { IAutoMovieControlRecordFlow } from "@automovie/interface";

/**
 * A render's forward-flow files being written frame by frame, as
 * `writeFlowChannelFrame` adds them and `finishFlowChannel` records them.
 */
export interface IFlowChannelWriter {
  /** Folder of the control files. */
  readonly frameDir: string;

  /** Store one file whole. */
  readonly write: (path: string, data: Uint8Array) => Promise<void>;

  /** The flow frames so far, in index order. */
  readonly frames: IAutoMovieControlRecordFlow.IFrame[];
}
