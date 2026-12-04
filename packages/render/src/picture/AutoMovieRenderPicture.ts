import { AutoMovieEnginePicture } from "@automovie/engine";
import type {
  IAutoMovieRasterComparison,
  IAutoMovieRasterImage,
  IAutoMovieRasterPoint,
} from "@automovie/interface";

import { compareRastersImplementation } from "../internal/raster-processing/compareRastersImplementation";
import { crcPngChunk } from "../internal/raster-processing/crcPngChunk";
import { stampRasterLabelImplementation } from "../internal/raster-processing/stampRasterLabelImplementation";

/*
 * The eight bytes every PNG file starts with.
 */
const SIGNATURE: readonly number[] = [
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
];

/*
 * Samples per pixel of each PNG colour type, with the bit depths the
 * specification allows for it.
 */
const COLOUR_TYPES: Readonly<Record<number, IColourTypesEntry>> = {
  0: { channels: 1, depths: [1, 2, 4, 8, 16] },
  2: { channels: 3, depths: [8, 16] },
  3: { channels: 1, depths: [1, 2, 4, 8] },
  4: { channels: 2, depths: [8, 16] },
  6: { channels: 4, depths: [8, 16] },
};

/** Operations on the canonical picture and raster records. */
export namespace AutoMovieRenderPicture {
  /** The clamped rectangle the label stamp occupies on a picture. */
  export interface ILabelBox {
    /** Leftmost painted column. */
    left: number;
    /** Topmost painted row. */
    top: number;
    /** Number of columns in the paint box. */
    width: number;
    /** Number of rows in the paint box. */
    height: number;
  }

  /** Compare two equal-sized pictures and return a marked difference image. */
  export function compareRasters(
    before: IAutoMovieRasterImage,
    after: IAutoMovieRasterImage,
    tolerance: number = 0,
  ): IAutoMovieRasterComparison {
    return compareRastersImplementation(before, after, tolerance);
  }

  /** Decode PNG bytes to top-down 8-bit RGBA picture data. */
  export async function decodeRasterPng(
    bytes: Uint8Array,
  ): Promise<IAutoMovieRasterImage> {
    /*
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
     * It rejects a file that is not a PNG, a chunk whose CRC disagrees, a missing
     * header, palette or image data, an interlaced file, an unknown colour type,
     * bit depth, compression, filter method or row filter, and image data that does
     * not inflate to the size the header states, each with the reason; the caller
     * adds the file's name.
     */
    if (
      bytes.length < 8 ||
      !SIGNATURE.every(
        (byte: number, index: number): boolean => bytes[index] === byte,
      )
    )
      throw new Error("The bytes are not a PNG file");

    // Walk the chunks, checking each CRC.
    const view: DataView = new DataView(
      bytes.buffer,
      bytes.byteOffset,
      bytes.byteLength,
    );
    let header: Uint8Array | null = null;
    let palette: Uint8Array | null = null;
    const data: Uint8Array[] = [];
    let ended: boolean = false;
    for (let at: number = 8; at < bytes.length && !ended; ) {
      if (at + 12 > bytes.length) throw new Error("A PNG chunk is truncated");
      const length: number = view.getUint32(at);
      if (at + 12 + length > bytes.length)
        throw new Error("A PNG chunk is truncated");
      const type: string = String.fromCharCode(
        ...bytes.subarray(at + 4, at + 8),
      );
      const body: Uint8Array = bytes.subarray(at + 8, at + 8 + length);
      if (
        crcPngChunk(bytes.subarray(at + 4, at + 8 + length)) !==
        view.getUint32(at + 8 + length)
      )
        throw new Error(`The PNG chunk ${type} fails its CRC`);
      if (type === "IHDR") header = body;
      else if (type === "PLTE") palette = body;
      else if (type === "IDAT") data.push(body);
      else if (type === "IEND") ended = true;
      at += 12 + length;
    }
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
    const form: IDecodeRasterPngImplementationForm | undefined =
      COLOUR_TYPES[colour];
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

    // Undo each row's filter in place; `step` is the bytes of one whole pixel, at least one.
    const step: number = Math.max(1, (form.channels * depth) / 8);
    for (let y: number = 0; y < height; y++) {
      const start: number = y * (stride + 1) + 1;
      const filter: number = rows[start - 1]!;
      const above: number = start - (stride + 1);
      for (let x: number = 0; x < stride; x++) {
        const left: number = x >= step ? rows[start + x - step]! : 0;
        const up: number = y > 0 ? rows[above + x]! : 0;
        const corner: number = y > 0 && x >= step ? rows[above + x - step]! : 0;
        let predicted: number;
        if (filter === 0) predicted = 0;
        else if (filter === 1) predicted = left;
        else if (filter === 2) predicted = up;
        else if (filter === 3) predicted = Math.floor((left + up) / 2);
        else if (filter === 4) predicted = paeth(left, up, corner);
        else throw new Error(`PNG row ${y} has an unknown filter ${filter}`);
        rows[start + x] = (rows[start + x]! + predicted) & 0xff;
      }
    }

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

  /** Encode a picture as RGB PNG, or straight-alpha RGBA when requested. */
  export async function encodeRasterPng(
    raster: IAutoMovieRasterImage,
    options?: IEncodeRasterPngImplementationOptions,
  ): Promise<Uint8Array> {
    /*
     * Encode a picture, such as a drawn still, a contact sheet or a difference
     * image, as a lossless 8-bit RGB PNG, or with `alpha` as an 8-bit RGBA PNG.
     *
     * By default the picture is opaque, so alpha is dropped. With `alpha` the
     * raster's straight alpha is kept as the fourth channel, the PNG colour type 6
     * whose colour is not premultiplied (PNG specification, section 3.3), so a
     * transparent render's frame files carry its coverage. Rows use filter type 0
     * and one zlib stream made by `CompressionStream("deflate")`, which Node 22 and
     * every current browser provide as a global, so this module imports no Node
     * built-in and runs in a page as in a Node host. Encoding is therefore
     * asynchronous. `AutoMovieRenderPicture.decodeRasterPng` and every PNG reader
     * decode the result.
     *
     * It rejects a size that is not a positive whole number of pixels and a pixel
     * buffer whose length disagrees with the size.
     *
     * ```ts
     * await storage.writeFile(
     *   `${root}/still.png`,
     *   await AutoMovieRenderPicture.encodeRasterPng(picture),
     * );
     * ```
     */
    const { width, height, pixels } = raster;
    if (width <= 0 || height <= 0)
      throw new Error(`A PNG of ${width}x${height} pixels cannot be written`);
    if (pixels.length !== width * height * 4)
      throw new Error("Raster pixels do not match its size");

    // Each row is a filter byte 0 and its RGB triples, or RGBA quadruples.
    const channels: number = options?.alpha === true ? 4 : 3;
    const stride: number = width * channels + 1;
    const rows: Uint8Array<ArrayBuffer> = new Uint8Array(stride * height);
    for (let y: number = 0; y < height; y++)
      for (let x: number = 0; x < width; x++) {
        const from: number = (y * width + x) * 4;
        const to: number = y * stride + 1 + x * channels;
        rows[to] = pixels[from]!;
        rows[to + 1] = pixels[from + 1]!;
        rows[to + 2] = pixels[from + 2]!;
        if (channels === 4) rows[to + 3] = pixels[from + 3]!;
      }
    const compressed: Uint8Array = new Uint8Array(
      await new Response(
        new Blob([rows]).stream().pipeThrough(new CompressionStream("deflate")),
      ).arrayBuffer(),
    );

    // IHDR: size, bit depth 8, colour type 2 (RGB) or 6 (RGBA), deflate, filter method 0, no interlace.
    const header: Uint8Array = new Uint8Array(13);
    const view: DataView = new DataView(header.buffer);
    view.setUint32(0, width);
    view.setUint32(4, height);
    header.set([8, channels === 4 ? 6 : 2, 0, 0, 0], 8);
    const parts: Uint8Array[] = [
      Uint8Array.from(SIGNATURE),
      chunk("IHDR", header),
      chunk("IDAT", compressed),
      chunk("IEND", new Uint8Array(0)),
    ];
    const file: Uint8Array = new Uint8Array(
      parts.reduce(
        (sum: number, part: Uint8Array): number => sum + part.length,
        0,
      ),
    );
    let offset: number = 0;
    for (const part of parts) {
      file.set(part, offset);
      offset += part.length;
    }
    return file;
  }

  /** Hash the size and RGB bytes of a picture as `sha256:` plus lowercase hex. */
  export function hashRasterImage(
    image: IAutoMovieRasterImage,
  ): string {
    const count: number = image.width * image.height;
    if (image.pixels.length !== count * 4)
      throw new Error("Raster pixels do not match its size");

    const bytes: Uint8Array = new Uint8Array(8 + count * 3);
    const header: DataView = new DataView(bytes.buffer);
    header.setUint32(0, image.width);
    header.setUint32(4, image.height);
    for (let pixel: number = 0; pixel < count; ++pixel) {
      const destination: number = 8 + pixel * 3;
      const source: number = pixel * 4;
      bytes[destination] = image.pixels[source]!;
      bytes[destination + 1] = image.pixels[source + 1]!;
      bytes[destination + 2] = image.pixels[source + 2]!;
    }
    return AutoMovieEnginePicture.digestAutoMovieBytes(bytes);
  }

  /**
   * Measure the label's paint box in pixels before stamping it. The supplied
   * anchor is rounded, then moved left or up to fit the raster. Scale is a
   * positive safe integer glyph pixel size.
   */
  export function labelBox(
    raster: Pick<IAutoMovieRasterImage, "width" | "height">,
    text: string,
    scale: number,
    at: IAutoMovieRasterPoint,
  ): AutoMovieRenderPicture.ILabelBox {
    if (scale <= 0) throw new Error("Label scale must be a positive integer");
    const width: number = Math.min(
      raster.width,
      scale * (4 * [...text.toLowerCase()].length + 3),
    );
    const height: number = Math.min(raster.height, 9 * scale);
    return {
      left: Math.max(0, Math.min(Math.round(at.x), raster.width - width)),
      top: Math.max(0, Math.min(Math.round(at.y), raster.height - height)),
      width,
      height,
    };
  }

  /**
   * Burn a caption into the picture using the built-in 3-by-5 font. The default
   * anchor is the top-left pixel. The same clamped rectangle as {@link labelBox}
   * is painted with an opaque background and light glyphs.
   */
  export function stampRasterLabel(
    raster: IAutoMovieRasterImage,
    text: string,
    scale: number,
    at: IAutoMovieRasterPoint = { x: 0, y: 0 },
  ): void {
    stampRasterLabelImplementation(raster, text, scale, at);
  }

  /** Options for `encodeRasterPng`. */
  export interface IPngOptions {
    /** Encode straight-alpha RGBA when true; RGB otherwise. */
    alpha?: boolean;
  }
}

/*
 * The Paeth predictor of the PNG specification, section 9.4: the neighbour
 * nearest to left + up - corner.
 */
function paeth(left: number, up: number, corner: number): number {
  const estimate: number = left + up - corner;
  const toLeft: number = Math.abs(estimate - left);
  const toUp: number = Math.abs(estimate - up);
  const toCorner: number = Math.abs(estimate - corner);
  if (toLeft <= toUp && toLeft <= toCorner) return left;
  if (toUp <= toCorner) return up;
  return corner;
}

interface IDecodeRasterPngImplementationForm {
  channels: number;
  depths: readonly number[];
}

interface IColourTypesEntry {
  channels: number;
  depths: readonly number[];
}

/*
 * One PNG chunk: length, type, data and CRC-32 of type and data.
 */
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out: Uint8Array = new Uint8Array(12 + data.length);
  const view: DataView = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let index: number = 0; index < 4; index++)
    out[4 + index] = type.charCodeAt(index);
  out.set(data, 8);
  view.setUint32(
    8 + data.length,
    crcPngChunk(out.subarray(4, 8 + data.length)),
  );
  return out;
}

interface IEncodeRasterPngImplementationOptions {
  /*
   * Keep the raster's straight alpha as an RGBA PNG; absent or false writes
   * RGB.
   */
  alpha?: boolean;
}
