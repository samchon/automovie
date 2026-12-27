import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type { IAutoMovieControlRecordFlow } from "@automovie/interface";

import { framePath } from "../capture-guides/framePath";
import { FLOW_UNKNOWN } from "../optical-flow/FLOW_UNKNOWN";
import { colorForwardFlow } from "../optical-flow/colorForwardFlow";
import { encodeFlowFile } from "../optical-flow/encodeFlowFile";
import { encodeRasterPng } from "../raster-processing/encodeRasterPng";
import { FLOW_CHANNEL_FILES } from "./FLOW_CHANNEL_FILES";
import type { IFlowChannelWriter } from "./IFlowChannelWriter";
import { readSha256Hex } from "./readSha256Hex";

/**
 * Write one output frame's forward flow as its `.flo`, validity and
 * colour-wheel files, keeping each written file's SHA-256 and the count of
 * known pixels. Frames must be added once each, in index order.
 */
export async function writeFlowChannelFrame(
  writer: IFlowChannelWriter,
  index: number,
  seconds: number,
  next: number,
  flow: Float32Array,
  width: number,
  height: number,
): Promise<void> {
  const valid: Uint8ClampedArray = new Uint8ClampedArray(width * height * 4).fill(
    255,
  );
  let known: number = width * height;
  for (let at: number = 0; at < width * height; ++at)
    if (flow[at * 2] === FLOW_UNKNOWN) {
      --known;
      valid[at * 4] = 0;
      valid[at * 4 + 1] = 0;
      valid[at * 4 + 2] = 0;
    }
  const files: Record<keyof IAutoMovieControlRecordFlow.IFiles, Uint8Array> = {
    flow: encodeFlowFile(flow, width, height),
    valid: await encodeRasterPng({ width, height, pixels: valid }),
    color: await encodeRasterPng(colorForwardFlow(flow, width, height)),
  };
  const sha256: IAutoMovieControlRecordFlow.IFiles = {
    flow: "",
    valid: "",
    color: "",
  };
  for (const key of ["flow", "valid", "color"] as const) {
    await writer.write(
      framePath({ ...writer.files, suffix: FLOW_CHANNEL_FILES[key] }, index),
      files[key],
    );
    sha256[key] = readSha256Hex(
      AutoMovieGeometryPicture.digestAutoMovieBytes(files[key]),
    );
  }
  writer.frames.push({ index, seconds, next, known, sha256 });
}
