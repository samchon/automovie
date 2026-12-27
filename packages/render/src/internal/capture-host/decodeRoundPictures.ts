import type { IAutoMovieRasterImage } from "@automovie/interface";

import { decodeRasterPng } from "../raster-processing/decodeRasterPng";

/**
 * Decode the picture of an earlier round and the one that stands beside it now.
 *
 * Two files of the same bytes hold one picture, which is decoded once and given
 * for both.
 *
 * @param earlier The file of the earlier round, or null when it has none.
 * @param current The file of this capture, or null when it has none.
 * @param decode How a file is decoded.
 */
export async function decodeRoundPictures(
  earlier: Uint8Array | null,
  current: Uint8Array | null,
  decode: (file: Uint8Array) => Promise<IAutoMovieRasterImage> = (file) => decodeRasterPng(
    file,
  ),
): Promise<[earlier: IAutoMovieRasterImage | null, current: IAutoMovieRasterImage | null]> {
  const old: IAutoMovieRasterImage | null = earlier && await decode(earlier);
  if (current === null) return [old, null];
  const same: boolean = earlier?.length === current.length &&
    earlier.every((value: number, at: number): boolean => value === current[at]);
  return [old, same ? old : await decode(current)];
}
