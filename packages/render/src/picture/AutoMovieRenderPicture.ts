import type {
  IAutoMovieProductionPngProfile,
  IAutoMovieRasterComparison,
  IAutoMovieRasterImage,
  IAutoMovieRasterPoint,
} from "@automovie/interface";

import { compareRasters as compareRastersInternal } from "../internal/raster-processing/compareRasters";
import { decodeRasterPng as decodeRasterPngInternal } from "../internal/raster-processing/decodeRasterPng";
import { encodeRasterPng as encodeRasterPngInternal } from "../internal/raster-processing/encodeRasterPng";
import { encodeSamplePng as encodeSamplePngInternal } from "../internal/raster-processing/encodeSamplePng";
import { hashRasterImage as hashRasterImageInternal } from "../internal/raster-processing/hashRasterImage";
import { readRasterLabelBox } from "../internal/raster-processing/readRasterLabelBox";
import { stampRasterLabel as stampRasterLabelInternal } from "../internal/raster-processing/stampRasterLabel";
import type { IAutoMovieRenderRasterHost } from "./IAutoMovieRenderRasterHost";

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

    /**
     * The part of the box the text itself fills, inside the padding: from the
     * first glyph's left edge to the last one's right edge, one glyph high.
     */
    glyphs: IGlyphArea;
  }

  /** The rectangle one line of glyphs fills, in pixels of the picture. */
  export interface IGlyphArea {
    /** Leftmost glyph column. */
    left: number;

    /** Topmost glyph row. */
    top: number;

    /** Number of columns the text takes. */
    width: number;

    /** Number of rows of a glyph. */
    height: number;
  }

  /** Compare two equal-sized pictures and return a marked difference image. */
  export function compareRasters(
    before: IAutoMovieRasterImage,
    after: IAutoMovieRasterImage,
    tolerance?: number,
  ): IAutoMovieRasterComparison {
    return compareRastersInternal(before, after, tolerance);
  }

  /** Decode PNG bytes to top-down 8-bit RGBA picture data. */
  export function decodeRasterPng(
    bytes: Uint8Array,
    host?: Pick<IAutoMovieRenderRasterHost, "inflate" | "crc32">,
  ): Promise<IAutoMovieRasterImage> {
    return decodeRasterPngInternal(bytes, host);
  }

  /** Encode a picture as RGB PNG, or straight-alpha RGBA when requested. */
  export function encodeRasterPng(
    raster: IAutoMovieRasterImage,
    options?: IPngOptions,
  ): Promise<Uint8Array> {
    return encodeRasterPngInternal(raster, options);
  }

  /**
   * Encode samples from zero to one as a grey, RGB or alpha PNG of 8 or 16 bits
   * that states what its values mean, such as a depth picture in 16 bits.
   */
  export function encodeSamplePng(
    picture: ISamplePicture,
    host?: Pick<IAutoMovieRenderRasterHost, "deflate" | "crc32">,
  ): Promise<Uint8Array> {
    return encodeSamplePngInternal(picture, host);
  }

  /** Hash the size and RGB bytes of a picture as `sha256:` plus lowercase hex. */
  export function hashRasterImage(
    image: IAutoMovieRasterImage,
    host?: Pick<IAutoMovieRenderRasterHost, "digestSha256">,
  ): string {
    return hashRasterImageInternal(image, host);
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
    return readRasterLabelBox(raster, text, scale, at);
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
    at?: IAutoMovieRasterPoint,
  ): void {
    stampRasterLabelInternal(raster, text, scale, at);
  }

  /** Options for `encodeRasterPng`. */
  export interface IPngOptions {
    /** Encode straight-alpha RGBA when true; RGB otherwise. */
    alpha?: boolean;
    /** Optional host-supplied deflate and CRC-32 implementations. */
    host?: Pick<IAutoMovieRenderRasterHost, "deflate" | "crc32">;
  }

  /** Samples for `encodeSamplePng` with the facts of the file they become. */
  export interface ISamplePicture extends Pick<
    IAutoMovieProductionPngProfile,
    "width" | "height" | "bitDepth" | "color" | "colorSpace"
  > {
    /**
     * The channels of each pixel in turn, rows from the top, each from zero to
     * one. Alpha is straight, and `srgb` samples are already encoded.
     */
    samples: ArrayLike<number>;
  }
}
