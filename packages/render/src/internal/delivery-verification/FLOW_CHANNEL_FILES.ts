import type { IAutoMovieControlRecordFlow } from "@automovie/interface";

/**
 * The extension each forward-flow file takes after its frame number, as in
 * `frame_00042.flow.flo`.
 */
export const FLOW_CHANNEL_FILES: Readonly<IAutoMovieControlRecordFlow.IFiles> = {
  flow: "flow.flo",
  valid: "flow-valid.png",
  color: "flow.png",
};
