import type { IAutoMovieProductionVideoProfile } from "@automovie/interface";

import { DELIVERY_FORMATS } from "./DELIVERY_FORMATS";

/**
 * The ITU-T H.273 code points that spell sRGB in an MP4 `colr` box: primaries
 * 1 (BT.709), transfer 13 (IEC 61966-2-1 sRGB), matrix 1 (BT.709) and full
 * range. They are those of the shipped `h264` format, which the delivery
 * profile, the track probe and the normalizer check.
 */
export const MP4_SRGB_COLOUR: Readonly<
  IAutoMovieProductionVideoProfile["color"]
> = DELIVERY_FORMATS.h264.video.color;
