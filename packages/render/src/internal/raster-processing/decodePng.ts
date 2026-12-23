import type { IPngColourType } from "./IPngColourType";
import type { IPngChunkWalk } from "./IPngChunkWalk";
import type { IPngTexels } from "./IPngTexels";
import { PNG_COLOUR_TYPES } from "./PNG_COLOUR_TYPES";
import { PNG_INTERLACE_PASSES } from "./PNG_INTERLACE_PASSES";
import { SIGNATURE } from "./SIGNATURE";
import { crcPngChunk } from "./crcPngChunk";
import { inflatePngData } from "./inflatePngData";
import { unfilterPngScanlines } from "./unfilterPngScanlines";
import { walkPngChunks } from "./walkPngChunks";

/**
 * Decode any PNG file the specification allows: grey, RGB, palette, grey with
 * alpha and RGBA at every bit depth of each, interlaced or not, with its
 * transparency chunk. Samples under 8 bits are scaled to the full byte and
 * samples of 16 bits are kept whole. Pixels are not colour-managed.
 *
 * It rejects a file that is not a PNG, a cut chunk, a missing header, palette
 * or image data, an unknown colour type, bit depth, compression, filter or
 * interlace method and image data that does not inflate to the size the header
 * states, each with the reason; the caller adds the file's name.
 *
 * @param checksums Whether a chunk whose CRC disagrees is refused.
 * @param transparency Whether the transparency chunk is read; the pixels it
 *   would clear stay opaque otherwise.
 * @reference W3C PNG specification, third edition, sections 5, 8, 9 and 11.
 */
export async function decodePng(
  bytes: Uint8Array,
  { checksums, transparency }: { checksums: boolean; transparency: boolean },
): Promise<IPngTexels> {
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
  let clear: Uint8Array | null = null;
  const data: Uint8Array[] = [];
  for (const chunk of walk.chunks) {
    if (chunk.crc === null || chunk.data.length !== chunk.length)
      throw new Error("A PNG chunk is truncated");
    if (checksums && crcPngChunk(chunk.checked) !== chunk.crc)
      throw new Error(`The PNG chunk ${chunk.type} fails its CRC`);
    if (chunk.type === "IHDR") header = chunk.data;
    else if (chunk.type === "PLTE") palette = chunk.data;
    else if (chunk.type === "tRNS" && transparency) clear = chunk.data;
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
  if (header[12]! > 1) throw new Error("The PNG's interlace method is unknown");
  if (colour === 3 && (palette === null || palette.length % 3 !== 0))
    throw new Error("The palette PNG has no valid PLTE chunk");
  const { channels }: IPngColourType = form;
  // A grey or an RGB file clears one colour, given in its own samples.
  const key: readonly number[] | null =
    clear !== null && colour !== 3 && channels % 2 === 1
      ? Array.from(
          { length: channels },
          (_: unknown, i: number): number =>
            (clear[i * 2]! << 8) | clear[i * 2 + 1]!,
        )
      : null;

  // The passes, each a smaller picture with its own rows.
  const passes: IPass[] = (
    header[12] === 1 ? PNG_INTERLACE_PASSES : [[0, 0, 1, 1] as const]
  ).flatMap(([x, y, dx, dy]): IPass[] => {
    const columns: number = Math.ceil((width - x) / dx);
    const rows: number = Math.ceil((height - y) / dy);
    return columns < 1 || rows < 1
      ? []
      : [
          {
            ...{ x, y, dx, dy, columns, rows },
            stride: Math.ceil((columns * channels * depth) / 8),
          },
        ];
  });
  const raw: Uint8Array = await inflatePngData(data);
  const expected: number = passes.reduce(
    (sum: number, pass: IPass): number => sum + pass.rows * (pass.stride + 1),
    0,
  );
  if (raw.length !== expected)
    throw new Error(
      `The PNG's image data holds ${raw.length} bytes where its header asks for ${expected}`,
    );

  const texels: Uint8Array | Uint16Array =
    depth === 16
      ? new Uint16Array(width * height * 4)
      : new Uint8Array(width * height * 4);
  const top: number = (1 << depth) - 1;
  const full: number = depth === 16 ? 65535 : 255;
  // An index stays an index, and a sample is spread over the full range.
  const spread: number = depth < 8 && colour !== 3 ? 255 / top : 1;
  const samples: [number, number, number, number] = [0, 0, 0, 0];
  let at: number = 0;
  for (const pass of passes) {
    const size: number = pass.rows * (pass.stride + 1);
    const rows: Uint8Array = raw.subarray(at, at + size);
    at += size;
    // Undo each row's filter in place; a whole pixel is at least one byte.
    unfilterPngScanlines(
      rows,
      pass.stride,
      Math.max(1, (channels * depth) / 8),
    );
    for (let row: number = 0; row < pass.rows; ++row) {
      const start: number = row * (pass.stride + 1) + 1;
      let target: number = ((pass.y + row * pass.dy) * width + pass.x) * 4;
      const step: number = pass.dx * 4;
      if (depth === 8 && channels >= 3 && key === null) {
        // The usual files, without a look at each sample.
        const end: number = start + pass.stride;
        for (let source: number = start; source < end; source += channels) {
          texels[target] = rows[source]!;
          texels[target + 1] = rows[source + 1]!;
          texels[target + 2] = rows[source + 2]!;
          texels[target + 3] = channels === 4 ? rows[source + 3]! : 255;
          target += step;
        }
        continue;
      }
      for (let column: number = 0; column < pass.columns; ++column) {
        for (let channel: number = 0; channel < channels; ++channel) {
          const index: number = column * channels + channel;
          const bit: number = index * depth;
          samples[channel] =
            depth === 16
              ? (rows[start + index * 2]! << 8) | rows[start + index * 2 + 1]!
              : depth === 8
                ? rows[start + index]!
                : (rows[start + (bit >> 3)]! >> (8 - depth - (bit & 7))) & top;
        }
        if (colour === 3) {
          const entry: number = samples[0] * 3;
          if (entry + 3 > palette!.length)
            throw new Error(`PNG palette index ${samples[0]} is out of range`);
          texels[target] = palette![entry]!;
          texels[target + 1] = palette![entry + 1]!;
          texels[target + 2] = palette![entry + 2]!;
          texels[target + 3] = clear?.[samples[0]] ?? 255;
        } else {
          const cleared: boolean =
            key !== null &&
            key.every(
              (value: number, channel: number): boolean =>
                value === samples[channel],
            );
          const last: number = channels - 1;
          for (let channel: number = 0; channel < 3; ++channel)
            texels[target + channel] = Math.round(
              samples[channels < 3 ? 0 : channel]! * spread,
            );
          texels[target + 3] = cleared
            ? 0
            : channels % 2 === 0
              ? samples[last]!
              : full;
        }
        target += step;
      }
    }
  }
  return { width, height, data: texels };
}

/** One pass of the rows: where its pixels go and how its rows are stored. */
interface IPass {
  x: number;
  y: number;
  dx: number;
  dy: number;
  columns: number;
  rows: number;
  stride: number;
}
