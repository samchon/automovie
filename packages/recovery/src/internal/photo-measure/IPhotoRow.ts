import type {
  AutoMovieRecoveryPhotoSource,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IPhotoFamily } from "./IPhotoFamily";

/** One marked length and the share of each of its family's axes in it. */
export interface IPhotoRow {
  readonly family: IPhotoFamily;

  /** The measure it shows, or its family where it shows none by itself. */
  readonly field: string;

  readonly coefficients: readonly number[];

  /** The one axis it shows, or null for a mixture. */
  readonly axis: number | null;

  readonly pixels: number;

  /** Greatest length an envelope admits, or null for a direct reading. */
  readonly limit: number | null;

  readonly source: AutoMovieRecoveryPhotoSource;
  readonly path: string;

  /** Marked coordinates and their signs in the length. */
  readonly ends: ReadonlyMap<string, number>;

  /** Image row of a width. */
  readonly y: number | null;

  /** Direction of the image's right side in the subject's frame. */
  readonly right: AutoMovieVector3Tuple;
}
