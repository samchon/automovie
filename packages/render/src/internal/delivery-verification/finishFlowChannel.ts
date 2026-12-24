import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type { IAutoMovieControlRecordFlow } from "@automovie/interface";

import { framePattern } from "../capture-guides/framePattern";
import { FLOW_CHANNEL_FILES } from "./FLOW_CHANNEL_FILES";
import type { IFlowChannelWriter } from "./IFlowChannelWriter";
import { readSha256Hex } from "./readSha256Hex";

/**
 * The forward flow written, with its input patterns, its frames and the
 * digest of their `.flo` digests as text lines, which a reader recomputes from
 * the record alone.
 */
export function finishFlowChannel(
  writer: IFlowChannelWriter,
): IAutoMovieControlRecordFlow {
  const lines: string = writer.frames
    .map((frame: IAutoMovieControlRecordFlow.IFrame): string =>
      `${frame.sha256.flow}\n`,
    )
    .join("");
  const pattern = (suffix: string): string =>
    framePattern({ ...writer.files, folder: "", suffix });
  return {
    inputPattern: {
      flow: pattern(FLOW_CHANNEL_FILES.flow),
      valid: pattern(FLOW_CHANNEL_FILES.valid),
      color: pattern(FLOW_CHANNEL_FILES.color),
    },
    frameCount: writer.frames.length,
    sequenceSha256: readSha256Hex(
      AutoMovieGeometryPicture.digestAutoMovieBytes(
        new TextEncoder().encode(lines),
      ),
    ),
    frames: [...writer.frames],
  };
}
