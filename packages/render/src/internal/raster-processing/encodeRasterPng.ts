import type { IAutoMovieRasterImage } from "@automovie/interface";

import type { AutoMovieRenderPicture } from "../../picture/AutoMovieRenderPicture";
import { writePngFile } from "./writePngFile";

/**
 * Encode a picture as RGB PNG, or straight-alpha RGBA when requested.
 *
 * The default 8-bit RGB PNG drops alpha. With `alpha` the raster's straight
 * alpha becomes the fourth channel of colour type 6, whose colour is not
 * premultiplied (PNG specification, section 3.3), so a transparent render's
 * frame files carry its coverage. Rows use filter type 0, and the file names no
 * colour space. {@link encodeSamplePng} writes other channels, 16 bits and a
 * colour meaning.
 *
 * @param raster The picture, top-down 8-bit RGBA.
 * @param options Whether to keep alpha.
 * @returns The PNG file's bytes.
 * @throws For a width or height at or below zero, and for a pixel buffer whose
 *   length is not four bytes per pixel.
 */
export async function encodeRasterPng(
  raster: IAutoMovieRasterImage,
  options?: AutoMovieRenderPicture.IPngOptions,
): Promise<Uint8Array> {
  const { width, height, pixels } = raster;
  if (width <= 0 || height <= 0)
    throw new Error(`A PNG of ${width}x${height} pixels cannot be written`);
  if (pixels.length !== width * height * 4)
    throw new Error("Raster pixels do not match its size");

  // Each row is a filter byte 0 and its RGB triples, or RGBA quadruples.
  const alpha: boolean = options?.alpha === true;
  const channels: number = alpha ? 4 : 3;
  const stride: number = width * channels + 1;
  const totalBytes: number = stride * height;
  const rows: Uint8Array<ArrayBuffer> = new Uint8Array(totalBytes);
  const sourceRowBytes: number = width * 4;
  if (alpha) {
    for (let y: number = 0; y < height; y++) {
      const rowOffset: number = y * stride;
      rows[rowOffset] = 0;
      const sourceOffset: number = y * sourceRowBytes;
      rows.set(
        pixels.subarray(sourceOffset, sourceOffset + sourceRowBytes),
        rowOffset + 1,
      );
    }
  } else {
    for (let y: number = 0; y < height; y++) {
      const rowOffset: number = y * stride;
      rows[rowOffset] = 0;
      let from: number = y * sourceRowBytes;
      const end: number = from + sourceRowBytes;
      const end4: number = end - 12;
      let to: number = rowOffset + 1;
      while (from <= end4) {
        rows[to] = pixels[from]!;
        rows[to + 1] = pixels[from + 1]!;
        rows[to + 2] = pixels[from + 2]!;
        rows[to + 3] = pixels[from + 4]!;
        rows[to + 4] = pixels[from + 5]!;
        rows[to + 5] = pixels[from + 6]!;
        rows[to + 6] = pixels[from + 8]!;
        rows[to + 7] = pixels[from + 9]!;
        rows[to + 8] = pixels[from + 10]!;
        rows[to + 9] = pixels[from + 12]!;
        rows[to + 10] = pixels[from + 13]!;
        rows[to + 11] = pixels[from + 14]!;
        from += 16;
        to += 12;
      }
      while (from < end) {
        rows[to] = pixels[from]!;
        rows[to + 1] = pixels[from + 1]!;
        rows[to + 2] = pixels[from + 2]!;
        from += 4;
        to += 3;
      }
    }
  }

  return writePngFile(
    { width, height, depth: 8, colour: alpha ? 6 : 2 },
    [],
    rows,
    options?.host,
  );
}
