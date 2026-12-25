import type {
  IAutoMovieDrawResult,
  IAutoMovieRasterImage,
} from "@automovie/interface";

import { decodeDrawBytes } from "./decodeDrawBytes";

/**
 * Turn a draw page's picture back into the raster the capture core reads: the
 * base64 RGBA bytes of an `IAutoMovieDrawResult`, rows from the top, at the
 * size it states.
 *
 * Decodes through `decodeDrawBytes`. It throws when the
 * stated size is not the expected raster, or the bytes are not that size's,
 * naming both.
 */
export function decodeDrawPixels(
  result: Pick<IAutoMovieDrawResult, "pixels" | "width" | "height">,
  expected: Pick<IAutoMovieRasterImage, "width" | "height">,
  bytesPerPixel: number = 4,
): IAutoMovieRasterImage {
  if (result.width !== expected.width || result.height !== expected.height)
    throw new Error(
      `The page drew ${result.width}x${result.height} pixels where ${expected.width}x${expected.height} were asked`,
    );
  const expectedLength: number = result.width * result.height * bytesPerPixel;
  const raw: Uint8Array = decodeDrawBytes(result.pixels);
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
