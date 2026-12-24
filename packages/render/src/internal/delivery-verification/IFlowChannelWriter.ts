import type { IAutoMovieControlRecordFlow } from "@automovie/interface";

import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";

/**
 * A render's forward-flow files being written frame by frame, as
 * `writeFlowChannelFrame` adds them and `finishFlowChannel` records them.
 */
export interface IFlowChannelWriter {
  /** The files of the picture the flow stands beside, one for each frame. */
  readonly files: IAutoMovieRenderFrameSequence;

  /** Store one file whole. */
  readonly write: (path: string, data: Uint8Array) => Promise<void>;

  /** The flow frames so far, in index order. */
  readonly frames: IAutoMovieControlRecordFlow.IFrame[];
}
