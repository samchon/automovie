import type { IAutoMovieRasterImage } from "@automovie/interface";

import type { IAutoMovieRenderRasterHost } from "../../picture/IAutoMovieRenderRasterHost";
import { PNG_COLOUR_CHUNKS } from "./PNG_COLOUR_CHUNKS";
import { writePngChunk } from "./writePngChunk";
import { writePngFile } from "./writePngFile";

/**
 * Encode top-down 16-bit RGBA (`rgba64le`, 8 bytes per pixel) as a 16-bit RGB
 * or straight-alpha RGBA PNG file with its colour-meaning chunks (`cICP` for PQ
 * or HLG, `sRGB` for sRGB).
 *
 * @reference W3C PNG specification, third edition, sections 7.1, 11.3.2.3 and
 *   11.3.2.6; ITU-T H.273, tables 2 and 3.
 */
export async function encodeDeepPng(
  raster: IAutoMovieRasterImage,
  encoding: "srgb" | "pq" | "hlg",
  options?: {
    readonly alpha?: boolean;
    readonly host?: Pick<IAutoMovieRenderRasterHost, "deflate" | "crc32">;
  },
): Promise<Uint8Array> {
  const { width, height, pixels } = raster;
  if (width <= 0 || height <= 0)
    throw new Error(`A PNG of ${width}x${height} pixels cannot be written`);
  if (pixels.length !== width * height * 8)
    throw new Error("Deep raster pixels do not match its size");

  const alpha: boolean = options?.alpha === true;
  const stride: number = width * (alpha ? 8 : 6) + 1;
  const rows: Uint8Array<ArrayBuffer> = new Uint8Array(stride * height);
  for (let y: number = 0; y < height; ++y) {
    let dst: number = y * stride;
    rows[dst++] = 0;
    let src: number = y * width * 8;
    for (let x: number = 0; x < width; ++x) {
      // Swap each little-endian uint16 channel to big-endian network order for PNG.
      rows[dst++] = pixels[src + 1]!;
      rows[dst++] = pixels[src]!;
      rows[dst++] = pixels[src + 3]!;
      rows[dst++] = pixels[src + 2]!;
      rows[dst++] = pixels[src + 5]!;
      rows[dst++] = pixels[src + 4]!;
      if (alpha) {
        rows[dst++] = pixels[src + 7]!;
        rows[dst++] = pixels[src + 6]!;
      }
      src += 8;
    }
  }
  const chunks: Uint8Array[] =
    encoding === "srgb"
      ? PNG_COLOUR_CHUNKS.srgb.map(
          ([type, data]: readonly [string, readonly number[]]): Uint8Array =>
            writePngChunk(type, Uint8Array.from(data), options?.host),
        )
      : [
          writePngChunk(
            "cICP",
            Uint8Array.from([1, encoding === "pq" ? 16 : 18, 0, 1]),
            options?.host,
          ),
        ];
  return writePngFile(
    { width, height, depth: 16, colour: alpha ? 6 : 2 },
    chunks,
    rows,
    options?.host,
  );
}
