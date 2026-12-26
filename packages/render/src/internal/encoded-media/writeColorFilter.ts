import type { IAutoMovieDeliveryFormat } from "@automovie/interface";

import { SCREEN_VIEW } from "../raster-processing/SCREEN_VIEW";
import { COLOR_NAMES } from "./COLOR_NAMES";

/**
 * The FFmpeg filter that brings drawn pictures to the raster and colour of a
 * delivery.
 *
 * A delivery in BT.709 primaries and sRGB transfer needs only the matrix and
 * the range, which `scale` applies. Any other goes through `zscale`, using
 * 16-bit planar RGB (`gbrp16le`, or `gbrap16le` when the output format carries
 * alpha) when the input carries 16 bits a sample so step depth and alpha are
 * preserved. For 16-bit PQ or HLG inputs the samples already carry HDR light
 * above white on their transfer curve in BT.709 primaries, so `zscale` reads
 * them with that transfer and converts primaries and range without clipping at
 * white; HLG sets `npl` to `SCREEN_VIEW.peak` (1000 cd/m²) so the HLG OOTF
 * evaluates at system gamma 1.2 (Rec. ITU-R BT.2100-2 Table 5).
 *
 * @reference Report ITU-R BT.2408-7, section 2.1; Rec. ITU-R BT.2100-2,
 *   table 5; [zimg](https://github.com/sekrit-twc/zimg): nominal peak luminance
 *   and error-diffusion dithering in colour conversion.
 */
export function writeColorFilter(
  { width, height }: { width: number; height: number },
  color: IAutoMovieDeliveryFormat.IColor,
  deep: boolean = false,
  alpha: boolean = false,
): string {
  const matrix: string = COLOR_NAMES.matrix[color.matrix]!;
  const range: string = color.fullRange ? "full" : "limited";
  if (color.primaries === 1 && color.transfer === 13)
    return `scale=w=${width}:h=${height}:out_color_matrix=${matrix}:out_range=${range}`;
  const inputTransfer: string =
    deep && (color.transfer === 16 || color.transfer === 18)
      ? COLOR_NAMES.transfer[color.transfer]!
      : "iec61966-2-1";
  const planar: string = alpha
    ? deep
      ? "format=gbrap16le"
      : "format=gbrap"
    : deep
      ? "format=gbrp16le"
      : "format=gbrp";
  const nominalPeak: number =
    deep && color.transfer === 18 ? SCREEN_VIEW.peak : SCREEN_VIEW.white;
  return [
    `scale=w=${width}:h=${height}`,
    planar,
    [
      `zscale=min=gbr:pin=bt709:tin=${inputTransfer}:rin=full`,
      `m=${matrix}`,
      `p=${COLOR_NAMES.primaries[color.primaries]}`,
      `t=${COLOR_NAMES.transfer[color.transfer]}`,
      `r=${range}`,
      `npl=${nominalPeak}`,
      "dither=error_diffusion",
    ].join(":"),
  ].join(",");
}
