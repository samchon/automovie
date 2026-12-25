import type { IAutoMovieDrawResult } from "@automovie/interface";

/** Unencoded draw result metadata and top-down RGBA bytes plus reused scratch buffer. */
export interface IReadDrawResultParts {
  /** Draw result metadata with empty `pixels` string. */
  readonly metadata: IAutoMovieDrawResult;

  /** Packed top-down output RGBA bytes. */
  readonly rawPixels: Uint8Array;

  /** Reused `gl.readPixels` buffer for the next draw call, when CPU readback ran. */
  readonly readBuffer?: Uint8Array;

  /** Reused half-float `gl.readPixels` buffer when synchronous deep readback ran. */
  readonly deepReadBuffer?: Uint16Array;
}
