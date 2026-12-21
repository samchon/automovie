import type { IAutoMovieImage } from "@automovie/interface";
import * as THREE from "three";

import { PNG_COLOUR_TYPES } from "../raster-processing/PNG_COLOUR_TYPES";
import { SIGNATURE } from "../raster-processing/SIGNATURE";
import { unfilterPngScanlines } from "../raster-processing/unfilterPngScanlines";
import { walkPngChunks } from "../raster-processing/walkPngChunks";

/**
 * Decode an image a model carries into an RGBA texture the shot cache owns like
 * a loaded asset.
 *
 * The decoder reads the subset engine admission allows: a non-interlaced 8-bit
 * greyscale, RGB, greyscale-alpha or RGBA PNG (W3C PNG, 2nd edition). It joins
 * the IDAT chunks, inflates them as one zlib stream with the platform
 * `DecompressionStream`, reverses the five scanline filters of section 9 and
 * expands every pixel to RGBA, with alpha 255 where the image has none. Rows
 * keep file order and `flipY` stays false, so the first PNG row samples at `v =
 * 0` as glTF specifies. Pixels are not colour-managed or premultiplied; the
 * binding later chooses sRGB or linear decoding. Sampling defaults match a
 * loaded image texture: linear magnification, trilinear minification and
 * generated mipmaps. Chunk checksums are not verified, but a short or
 * mismatched data stream, an unknown filter or an unsupported header rejects
 * with the image id.
 */
export async function decodeImage(
  image: IAutoMovieImage,
): Promise<THREE.DataTexture> {
  function refuse(reason: string): Error {
    return new Error(`Carried image "${image.id}" ${reason}.`);
  }
  const binary: string = atob(image.data);
  const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(binary.length);
  for (let i: number = 0; i < binary.length; ++i)
    bytes[i] = binary.charCodeAt(i);
  if (SIGNATURE.some((value: number, i: number): boolean => bytes[i] !== value))
    throw refuse("is not a PNG");
  // The chunk walk checks no CRC: admission never checks one, so neither does
  // this path.
  let width: number = 0;
  let height: number = 0;
  let channels: number | undefined;
  const data: Uint8Array<ArrayBuffer>[] = [];
  for (const chunk of walkPngChunks(bytes).chunks) {
    if (chunk.data.length !== chunk.length) throw refuse("ends inside a chunk");
    const body: Uint8Array = chunk.data;
    if (chunk.type === "IHDR") {
      // A palette image is one sample per pixel too, but its samples are
      // indices, which admission refuses.
      const samples: number | undefined =
        body[9] === 3 ? undefined : PNG_COLOUR_TYPES[body[9]!]?.channels;
      if (
        chunk.length !== 13 ||
        body[8] !== 8 ||
        samples === undefined ||
        body[10] !== 0 ||
        body[11] !== 0 ||
        body[12] !== 0
      )
        throw refuse(
          "must be a non-interlaced 8-bit greyscale, greyscale-alpha, RGB or RGBA PNG",
        );
      const fields: DataView = new DataView(
        body.buffer,
        body.byteOffset,
        body.byteLength,
      );
      width = fields.getUint32(0);
      height = fields.getUint32(4);
      channels = samples;
    } else if (chunk.type === "IDAT") data.push(body.slice());
  }
  if (channels === undefined || data.length === 0)
    throw refuse("has no image header or data");
  const stride: number = width * channels;
  const raw: Uint8Array = new Uint8Array(
    await new Response(
      new Blob(data).stream().pipeThrough(new DecompressionStream("deflate")),
    ).arrayBuffer(),
  );
  if (raw.length !== (stride + 1) * height)
    throw refuse("has image data that does not match its size");
  for (let y: number = 0; y < height; ++y) {
    const filter: number = raw[y * (stride + 1)]!;
    if (filter > 4) throw refuse(`uses unknown scanline filter ${filter}`);
  }
  // Rows keep their filter bytes; each pixel is read past its row's one.
  unfilterPngScanlines(raw, stride, channels);
  const rgba: Uint8Array = new Uint8Array(width * height * 4);
  const rowBytes: number = stride + 1;
  if (channels === 4) {
    for (let y: number = 0; y < height; ++y) {
      const srcRow: number = y * rowBytes + 1;
      rgba.set(raw.subarray(srcRow, srcRow + stride), y * width * 4);
    }
  } else if (channels === 3) {
    for (let y: number = 0; y < height; ++y) {
      let src: number = y * rowBytes + 1;
      let dst: number = y * width * 4;
      for (let x: number = 0; x < width; ++x) {
        rgba[dst] = raw[src]!;
        rgba[dst + 1] = raw[src + 1]!;
        rgba[dst + 2] = raw[src + 2]!;
        rgba[dst + 3] = 255;
        src += 3;
        dst += 4;
      }
    }
  } else if (channels === 2) {
    for (let y: number = 0; y < height; ++y) {
      let src: number = y * rowBytes + 1;
      let dst: number = y * width * 4;
      for (let x: number = 0; x < width; ++x) {
        const v: number = raw[src]!;
        rgba[dst] = v;
        rgba[dst + 1] = v;
        rgba[dst + 2] = v;
        rgba[dst + 3] = raw[src + 1]!;
        src += 2;
        dst += 4;
      }
    }
  } else {
    for (let y: number = 0; y < height; ++y) {
      let src: number = y * rowBytes + 1;
      let dst: number = y * width * 4;
      for (let x: number = 0; x < width; ++x) {
        const v: number = raw[src++]!;
        rgba[dst] = v;
        rgba[dst + 1] = v;
        rgba[dst + 2] = v;
        rgba[dst + 3] = 255;
        dst += 4;
      }
    }
  }
  const texture: THREE.DataTexture = new THREE.DataTexture(
    rgba,
    width,
    height,
    THREE.RGBAFormat,
    THREE.UnsignedByteType,
  );
  texture.name = image.id;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
