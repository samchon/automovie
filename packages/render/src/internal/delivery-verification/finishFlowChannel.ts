import type { IAutoMovieControlRecordFlow } from "@automovie/interface";

import { framePattern } from "../capture-guides/framePattern";
import { FLOW_CHANNEL_FILES } from "./FLOW_CHANNEL_FILES";
import type { IFlowChannelWriter } from "./IFlowChannelWriter";
import { digestFrameSequence } from "./digestFrameSequence";

/**
 * The forward flow written, with its input patterns, its frames and the
 * digest of their `.flo` files.
 */
export function finishFlowChannel(
  writer: IFlowChannelWriter,
): IAutoMovieControlRecordFlow {
  const pattern = (suffix: string): string =>
    framePattern({ ...writer.files, folder: "", suffix });
  return {
    inputPattern: {
      flow: pattern(FLOW_CHANNEL_FILES.flow),
      valid: pattern(FLOW_CHANNEL_FILES.valid),
      color: pattern(FLOW_CHANNEL_FILES.color),
    },
    frameCount: writer.frames.length,
    sequenceSha256: digestFrameSequence(
      writer.frames.map((
        { sha256 }: IAutoMovieControlRecordFlow.IFrame,
      ): string =>
        sha256.flow,
      ),
    ),
    frames: [...writer.frames],
  };
}
