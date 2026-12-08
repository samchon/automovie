import type {
  IAutoMovieDrawResult,
  IAutoMovieRasterImage,
} from "@automovie/interface";

import type { INodeBufferConstructor } from "./INodeBufferConstructor";
import { readNodeBuffer } from "./readNodeBuffer";

interface IUint8ArrayWithFromBase64 {
  fromBase64?(text: string): Uint8Array;
}

/**
 * Turn a draw page's picture back into the raster the capture core reads: the
 * base64 RGBA bytes of an `IAutoMovieDrawResult`, rows from the top, at the
 * size it states.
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
  const fromBase64: ((text: string) => Uint8Array) | undefined = (
    Uint8Array as IUint8ArrayWithFromBase64
  ).fromBase64;
  if (fromBase64 !== undefined) {
    const raw: Uint8Array = fromBase64(result.pixels);
    if (raw.length !== expectedLength)
      throw new Error(
        `The page returned ${raw.length} bytes for a ${result.width}x${result.height} RGBA picture of ${expectedLength}`,
      );
    const pixels: Uint8ClampedArray = new Uint8ClampedArray(
      raw.buffer,
      raw.byteOffset,
      raw.byteLength,
    );
    return { width: result.width, height: result.height, pixels };
  }
  const buffer: INodeBufferConstructor | undefined = readNodeBuffer();
  if (buffer !== undefined) {
    const raw: Uint8Array = buffer.from(result.pixels, "base64");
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
  const text: string = atob(result.pixels);
  if (text.length !== expectedLength)
    throw new Error(
      `The page returned ${text.length} bytes for a ${result.width}x${result.height} RGBA picture of ${expectedLength}`,
    );
  const pixels: Uint8ClampedArray = new Uint8ClampedArray(text.length);
  for (let index: number = 0; index < text.length; index++)
    pixels[index] = text.charCodeAt(index);
  return { width: result.width, height: result.height, pixels };
}
