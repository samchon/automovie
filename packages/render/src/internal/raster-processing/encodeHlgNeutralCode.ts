import { AutoMovieGeometryMath } from "@automovie/geometry";

import { SCREEN_VIEW } from "./SCREEN_VIEW";

/**
 * The 16-bit Rec. ITU-R BT.2100-2 HLG code of a neutral (achromatic `r = g = b`)
 * linear-light value where `1.0` equals `SCREEN_VIEW.white` (203 cd/m²).
 *
 * Uses the exact BT.2100-2 luminance weights and transfer function once for the
 * shared channel so repeated neutral values cached by half-float or sRGB byte
 * match `encodeDeepTransfer` bit-for-bit.
 *
 * @reference Rec. ITU-R BT.2100-2, table 5; Report ITU-R BT.2408-7, section 2.1.
 */
export function encodeHlgNeutralCode(light: number): number {
  const d: number = Math.max(0, (light * SCREEN_VIEW.white) / SCREEN_VIEW.peak);
  if (d <= 0) return 0;
  const yd: number = 0.2126 * d + 0.7152 * d + 0.0722 * d;
  const gain: number = yd > 0 ? AutoMovieGeometryMath.pow(yd, -1 / 6) : 0;
  const signal: number = Math.min(1, d * gain);
  const encoded: number =
    signal <= 0
      ? 0
      : signal <= 1 / 12
        ? Math.sqrt(3 * signal)
        : 0.17883277 * AutoMovieGeometryMath.log(12 * signal - 0.28466892) +
          0.55991073;
  return Math.min(65_535, Math.max(0, Math.round(encoded * 65_535)));
}
