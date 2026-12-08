import type {
  IAutoMovieDrawResult,
  IAutoMovieRasterImage,
} from "@automovie/interface";

import { DRAW_QOI_PREFIX } from "../draw-session/DRAW_QOI_PREFIX";
import type { INodeBufferConstructor } from "./INodeBufferConstructor";
import { decodeQoiRgba } from "./decodeQoiRgba";
import { readNodeBuffer } from "./readNodeBuffer";

interface IUint8ArrayWithFromBase64 {
  fromBase64?(text: string): Uint8Array;
}

function decodeBase64Bytes(text: string): Uint8Array {
  const fromBase64: ((value: string) => Uint8Array) | undefined = (
    Uint8Array as IUint8ArrayWithFromBase64
  ).fromBase64;
  if (fromBase64 !== undefined) return fromBase64(text);
  const buffer: INodeBufferConstructor | undefined = readNodeBuffer();
  if (buffer !== undefined) return buffer.from(text, "base64");
  const binary: string = atob(text);
  const out: Uint8Array = new Uint8Array(binary.length);
  for (let index: number = 0; index < binary.length; index++)
    out[index] = binary.charCodeAt(index);
  return out;
}

/**
 * Turn a draw page's picture back into the raster the capture core reads: the
 * base64 RGBA (or QOI-compressed `qoi:` base64 RGBA) bytes of an
 * `IAutoMovieDrawResult`, rows from the top, at the size it states.
 *
 * Decodes directly via TC39 `Uint8Array.fromBase64` when available, else
 * Node's native `Buffer.from(..., "base64")`, else `atob`. It throws when the
 * stated size is not the expected raster, or the bytes are not that size's,
 * naming both.
 */
export function decodeDrawPixels(
  result: Pick<IAutoMovieDrawResult, "pixels" | "width" | "height">,
  expected: Pick<IAutoMovieRasterImage, "width" | "height">,
): IAutoMovieRasterImage {
  if (result.width !== expected.width || result.height !== expected.height)
    throw new Error(
      `The page drew ${result.width}x${result.height} pixels where ${expected.width}x${expected.height} were asked`,
    );
  const expectedLength: number = result.width * result.height * 4;
  if (result.pixels.startsWith(DRAW_QOI_PREFIX)) {
    const compressed: Uint8Array = decodeBase64Bytes(
      result.pixels.slice(DRAW_QOI_PREFIX.length),
    );
    const pixels: Uint8ClampedArray = decodeQoiRgba(compressed, expectedLength);
    return { width: result.width, height: result.height, pixels };
  }
  const raw: Uint8Array = decodeBase64Bytes(result.pixels);
  if (raw.length !== expectedLength)
    throw new Error(
      `The page returned ${raw.length} bytes for a ${result.width}x${result.height} RGBA picture of ${expectedLength}`,
    );
  const pixels: Uint8ClampedArray =
    raw.byteOffset === 0 && raw.buffer.byteLength === raw.byteLength
      ? new Uint8ClampedArray(raw.buffer, 0, raw.byteLength)
      : new Uint8ClampedArray(raw);
  return { width: result.width, height: result.height, pixels };
}
