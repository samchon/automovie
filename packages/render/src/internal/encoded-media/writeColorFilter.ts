import type { IAutoMovieDeliveryFormat } from "@automovie/interface";

import { SCREEN_VIEW } from "../raster-processing/SCREEN_VIEW";
import { COLOR_NAMES } from "./COLOR_NAMES";

/**
 * The FFmpeg filter that brings drawn pictures to the raster and colour of a
 * delivery.
 *
 * A delivery in BT.709 primaries and sRGB transfer needs only the matrix and
 * the range, which `scale` applies. Any other goes through `zscale`, using
 * 16-bit planar RGB (`gbrp16le`) when the input carries 16 bits a sample so
 * step depth is preserved. For 16-bit PQ or HLG inputs the samples already
 * carry HDR light above white on their transfer curve in BT.709 primaries, so
 * `zscale` reads them with that transfer and converts primaries and range
 * without clipping at white; 8-bit and deep SDR inputs arrive as sRGB.
 *
 * @reference Report ITU-R BT.2408-7, section 2.1; zimg, `API.md`.
 */
export function writeColorFilter(
  { width, height }: { width: number; height: number },
  color: IAutoMovieDeliveryFormat.IColor,
  deep: boolean = false,
): string {
  const matrix: string = COLOR_NAMES.matrix[color.matrix]!;
  const range: string = color.fullRange ? "full" : "limited";
  if (color.primaries === 1 && color.transfer === 13)
    return `scale=w=${width}:h=${height}:out_color_matrix=${matrix}:out_range=${range}`;
  const inputTransfer: string =
    deep && (color.transfer === 16 || color.transfer === 18)
      ? COLOR_NAMES.transfer[color.transfer]!
      : "iec61966-2-1";
  return [
    `scale=w=${width}:h=${height}`,
    deep ? "format=gbrp16le" : "format=gbrp",
    [
      `zscale=min=gbr:pin=bt709:tin=${inputTransfer}:rin=full`,
      `m=${matrix}`,
      `p=${COLOR_NAMES.primaries[color.primaries]}`,
      `t=${COLOR_NAMES.transfer[color.transfer]}`,
      `r=${range}`,
      `npl=${SCREEN_VIEW.white}`,
      "dither=error_diffusion",
    ].join(":"),
  ].join(",");
}
