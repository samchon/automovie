import type { IAutoMovieRasterImage } from "@automovie/interface";

import type { IPngChunkWalk } from "./IPngChunkWalk";
import type { IPngColourType } from "./IPngColourType";
import { PNG_COLOUR_TYPES } from "./PNG_COLOUR_TYPES";
import { SIGNATURE } from "./SIGNATURE";
import { crcPngChunk } from "./crcPngChunk";
import { unfilterPngScanlines } from "./unfilterPngScanlines";
import { walkPngChunks } from "./walkPngChunks";

/**
 * Decode a PNG file into the picture record the sheet, the comparison and the
 * content hash take: 8-bit RGBA rows from the top.
 *
 * It reads every non-interlaced PNG the specification allows: grey, RGB,
 * palette, grey with alpha and RGBA, at every bit depth of each, so a still
 * this package encoded and a still FFmpeg wrote read alike. A sample of 16 bits
 * keeps its high byte and a sample under 8 bits is scaled to the full byte.
 * Alpha comes from an alpha channel when the file has one and is 255 otherwise;
 * transparency chunks are ignored, because the picture record is opaque and no
 * consumer reads alpha. The zlib stream is inflated by
 * `DecompressionStream("deflate")`, a global of Node 22 and every current
 * browser, so the call is asynchronous and imports no Node built-in.
 *
 * It rejects a file that is not a PNG, a cut chunk, a chunk whose CRC
 * disagrees, a missing header, palette or image data, an interlaced file, an
 * unknown colour type, bit depth, compression, filter method or row filter,
 * and image data that does not inflate to the size the header states, each
 * with the reason; the caller adds the file's name.
 */
export async function decodeRasterPng(
  bytes: Uint8Array,
): Promise<IAutoMovieRasterImage> {
  if (
    bytes.length < 8 ||
    !SIGNATURE.every(
      (byte: number, index: number): boolean => bytes[index] === byte,
    )
  )
    throw new Error("The bytes are not a PNG file");

  // Walk the chunks, refusing a cut one and checking each CRC.
  const walk: IPngChunkWalk = walkPngChunks(bytes);
  let header: Uint8Array | null = null;
  let palette: Uint8Array | null = null;
  const data: Uint8Array[] = [];
  for (const chunk of walk.chunks) {
    if (chunk.crc === null || chunk.data.length !== chunk.length)
      throw new Error("A PNG chunk is truncated");
    if (crcPngChunk(chunk.checked) !== chunk.crc)
      throw new Error(`The PNG chunk ${chunk.type} fails its CRC`);
    if (chunk.type === "IHDR") header = chunk.data;
    else if (chunk.type === "PLTE") palette = chunk.data;
    else if (chunk.type === "IDAT") data.push(chunk.data);
  }
  if (walk.rest !== 0) throw new Error("A PNG chunk is truncated");
  if (header === null || header.length !== 13)
    throw new Error("The PNG has no valid IHDR chunk");
  if (data.length === 0) throw new Error("The PNG has no image data");

  // Header fields.
  const fields: DataView = new DataView(
    header.buffer,
    header.byteOffset,
    header.byteLength,
  );
  const width: number = fields.getUint32(0);
  const height: number = fields.getUint32(4);
  const depth: number = header[8]!;
  const colour: number = header[9]!;
  const form: IPngColourType | undefined = PNG_COLOUR_TYPES[colour];
  if (width === 0 || height === 0)
    throw new Error(`The PNG's size ${width}x${height} is empty`);
  if (form === undefined)
    throw new Error(`PNG colour type ${colour} is unknown`);
  if (!form.depths.includes(depth))
    throw new Error(`PNG colour type ${colour} has no bit depth ${depth}`);
  if (header[10] !== 0 || header[11] !== 0)
    throw new Error("The PNG's compression or filter method is unknown");
  if (header[12] !== 0) throw new Error("Interlaced PNG files are not read");
  if (colour === 3 && (palette === null || palette.length % 3 !== 0))
    throw new Error("The palette PNG has no valid PLTE chunk");

  // Inflate the joined image data.
  const joined: Uint8Array<ArrayBuffer> = new Uint8Array(
    data.reduce(
      (sum: number, part: Uint8Array): number => sum + part.length,
      0,
    ),
  );
  let offset: number = 0;
  for (const part of data) {
    joined.set(part, offset);
    offset += part.length;
  }
  let rows: Uint8Array;
  try {
    rows = new Uint8Array(
      await new Response(
        new Blob([joined])
          .stream()
          .pipeThrough(new DecompressionStream("deflate")),
      ).arrayBuffer(),
    );
  } catch (error) {
    throw new Error(
      `The PNG's image data does not inflate: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
  const stride: number = Math.ceil((width * form.channels * depth) / 8);
  if (rows.length !== (stride + 1) * height)
    throw new Error(
      `The PNG's image data holds ${rows.length} bytes where its header asks for ${(stride + 1) * height}`,
    );

  // Undo each row's filter in place; a whole pixel is at least one byte.
  unfilterPngScanlines(rows, stride, Math.max(1, (form.channels * depth) / 8));

  // Expand every pixel to 8-bit RGBA.
  const colours: Uint8Array = palette ?? new Uint8Array(0);
  const pixels: Uint8ClampedArray = new Uint8ClampedArray(width * height * 4);
  const top: number = (1 << Math.min(depth, 8)) - 1;
  for (let y: number = 0; y < height; y++) {
    const start: number = y * (stride + 1) + 1;
    function sample(index: number): number {
      if (depth === 16) return rows[start + index * 2]!;
      if (depth === 8) return rows[start + index]!;
      const bit: number = index * depth;
      return (rows[start + (bit >> 3)]! >> (8 - depth - (bit & 7))) & top;
    }
    for (let x: number = 0; x < width; x++) {
      const target: number = (y * width + x) * 4;
      const first: number = x * form.channels;
      if (colour === 3) {
        const entry: number = sample(first) * 3;
        if (entry + 3 > colours.length)
          throw new Error(`PNG palette index ${entry / 3} is out of range`);
        pixels.set(
          [colours[entry]!, colours[entry + 1]!, colours[entry + 2]!, 255],
          target,
        );
        continue;
      }
      function scale(value: number): number {
        return depth < 8 ? Math.round((value * 255) / top) : value;
      }
      if (form.channels <= 2) {
        const grey: number = scale(sample(first));
        pixels.set(
          [grey, grey, grey, form.channels === 2 ? sample(first + 1) : 255],
          target,
        );
      } else
        pixels.set(
          [
            sample(first),
            sample(first + 1),
            sample(first + 2),
            form.channels === 4 ? sample(first + 3) : 255,
          ],
          target,
        );
    }
  }
  return { width, height, pixels };
}
