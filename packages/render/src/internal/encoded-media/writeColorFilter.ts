import type { IAutoMovieDeliveryFormat } from "@automovie/interface";

import { COLOR_NAMES } from "./COLOR_NAMES";

/**
 * The FFmpeg filter that brings drawn sRGB pictures to the raster and colour of
 * a delivery.
 *
 * A delivery in the picture's own primaries and curve needs only the matrix and
 * the range, which `scale` applies. Any other goes through linear light in
 * `zscale`, where a white of the picture becomes {@link GRAPHICS_WHITE} of a PQ
 * or HLG film, and the rounding error of each sample is spread over its
 * neighbours, so that a deeper or a curved scale shows no stripes of its own.
 *
 * @reference Report ITU-R BT.2408-7, section 2.1; zimg, `API.md`.
 */
export function writeColorFilter(
  { width, height }: { width: number; height: number },
  color: IAutoMovieDeliveryFormat.IColor,
): string {
  const matrix: string = COLOR_NAMES.matrix[color.matrix]!;
  const range: string = color.fullRange ? "full" : "limited";
  if (color.primaries === 1 && color.transfer === 13)
    return `scale=w=${width}:h=${height}:out_color_matrix=${matrix}:out_range=${range}`;
  return [
    `scale=w=${width}:h=${height}`,
    "format=gbrp",
    [
      "zscale=min=gbr:pin=bt709:tin=iec61966-2-1:rin=full",
      `m=${matrix}`,
      `p=${COLOR_NAMES.primaries[color.primaries]}`,
      `t=${COLOR_NAMES.transfer[color.transfer]}`,
      `r=${range}`,
      `npl=${GRAPHICS_WHITE}`,
      "dither=error_diffusion",
    ].join(":"),
  ].join(",");
}

/** The light of a white page in a PQ or HLG film, in cd/m² (BT.2408, 2.1). */
const GRAPHICS_WHITE: number = 203;
