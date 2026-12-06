import type { IAutoMovieProductionVideoProfile } from "@automovie/interface";

/**
 * The ITU-T H.273 code points that spell sRGB in an MP4 `colr` box: primaries
 * 1 (BT.709), transfer 13 (IEC 61966-2-1 sRGB), matrix 1 (BT.709) and full
 * range. The delivery profile, the track probe and the normalizer all read
 * this one value.
 */
export const MP4_SRGB_COLOUR: Readonly<
  IAutoMovieProductionVideoProfile["color"]
> = {
  primaries: 1,
  transfer: 13,
  matrix: 1,
  fullRange: true,
};
