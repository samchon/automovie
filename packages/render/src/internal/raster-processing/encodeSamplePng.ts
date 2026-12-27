import type { AutoMovieRenderPicture } from "../../picture/AutoMovieRenderPicture";
import type { IAutoMovieRenderRasterHost } from "../../picture/IAutoMovieRenderRasterHost";
import { PNG_COLOUR_CHUNKS } from "./PNG_COLOUR_CHUNKS";
import { PNG_COLOUR_LAYOUTS } from "./PNG_COLOUR_LAYOUTS";
import { PNG_COLOUR_TYPES } from "./PNG_COLOUR_TYPES";
import { writePngChunk } from "./writePngChunk";
import { writePngFile } from "./writePngFile";

/**
 * Encode samples from zero to one as a PNG file of the stated channels, bits
 * and colour meaning.
 *
 * A sample `x` is stored as the nearest whole number to `x * (2^bits - 1)`,
 * the high byte first at 16 bits. Rows use filter type 0. An `sRGB` or a
 * `gAMA` chunk tells the meaning, and samples that are no colour carry
 * neither, so that a reader leaves them alone.
 *
 * @reference W3C PNG specification, third edition, sections 7.1, 11.2.1,
 *   11.3.2.2, 11.3.2.5 and 13.12.
 * @throws For an empty size, a sample count that does not fit it and a sample
 *   outside zero to one.
 */
export async function encodeSamplePng(
  picture: AutoMovieRenderPicture.ISamplePicture,
  host?: Pick<IAutoMovieRenderRasterHost, "deflate" | "crc32">,
): Promise<Uint8Array> {
  const { width, height, bitDepth, color, colorSpace, samples } = picture;
  if (width <= 0 || height <= 0)
    throw new Error(`A PNG of ${width}x${height} pixels cannot be written`);
  const colour: 0 | 2 | 4 | 6 = PNG_COLOUR_LAYOUTS[color];
  const across: number = width * PNG_COLOUR_TYPES[colour]!.channels;
  if (samples.length !== across * height)
    throw new Error(
      `A ${color} PNG of ${width}x${height} pixels takes ${across * height} samples, not ${samples.length}`,
    );

  const top: number = bitDepth === 16 ? 65535 : 255;
  const stride: number = across * (bitDepth / 8) + 1;
  const rows: Uint8Array<ArrayBuffer> = new Uint8Array(stride * height);
  let from: number = 0;
  for (let row: number = 0; row < height; ++row) {
    let to: number = row * stride + 1;
    for (const end: number = from + across; from < end; ++from) {
      const sample: number = samples[from]!;
      if (sample < 0 || sample > 1)
        throw new Error(
          `PNG sample ${from} is ${sample}, outside zero to one`,
        );
      const value: number = Math.round(sample * top);
      if (bitDepth === 16) rows[to++] = value >> 8;
      rows[to++] = value & 255;
    }
  }
  return writePngFile(
    { width, height, depth: bitDepth, colour },
    PNG_COLOUR_CHUNKS[colorSpace].map(
      ([type, data]: readonly [string, readonly number[]]): Uint8Array =>
        writePngChunk(type, Uint8Array.from(data), host),
    ),
    rows,
    host,
  );
}
