import type {
  IAutoMovieDrawCall,
  IAutoMovieDrawResult,
} from "@automovie/interface";

import { encodeDrawBase64 } from "../raster-processing/encodeDrawBase64";
import { encodeQoiRgba } from "../raster-processing/encodeQoiRgba";
import { DRAW_PACKED_JSON_KEY } from "./DRAW_PACKED_JSON_KEY";
import { DRAW_QOI_PREFIX } from "./DRAW_QOI_PREFIX";
import type { ILoaded } from "./ILoaded";
import type { IReadDrawResultParts } from "./IReadDrawResultParts";
import { drawCallParts } from "./drawCallParts";

/**
 * Execute one draw call and return a compact CDP-friendly reply:
 * - Losslessly compresses RGBA pixels with QOI (falling back to raw RGBA if
 *   incompressible), cutting CDP Base64 transfer by ~8-15x on 3D renders.
 * - Serializes draw metadata (including diagnostics and coverage rows) as one
 *   flat JSON string under {@link DRAW_PACKED_JSON_KEY}, bypassing Blink's
 *   per-object CDP graph serialization overhead.
 */
export async function drawCallPacked(
  loaded: ILoaded,
  call: IAutoMovieDrawCall,
): Promise<IAutoMovieDrawResult> {
  const parts: IReadDrawResultParts = await drawCallParts(loaded, call);
  if (
    loaded.qoiBuffer === undefined ||
    loaded.qoiBuffer.length < parts.rawPixels.length
  )
    loaded.qoiBuffer = new Uint8Array(parts.rawPixels.length);
  const compressed: Uint8Array | null = encodeQoiRgba(
    parts.rawPixels,
    loaded.qoiBuffer,
  );
  const pixels: string =
    compressed !== null
      ? `${DRAW_QOI_PREFIX}${encodeDrawBase64(compressed)}`
      : encodeDrawBase64(parts.rawPixels);
  const reply: IAutoMovieDrawResult = {
    pixels,
    width: parts.metadata.width,
    height: parts.metadata.height,
    labels: [],
    legend: [],
    camera: parts.metadata.camera,
    resolved: [],
  };
  Reflect.set(reply, DRAW_PACKED_JSON_KEY, JSON.stringify(parts.metadata));
  return reply;
}
