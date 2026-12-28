import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HLG_HERMITE } from "./HLG_HERMITE";

/** Exact binary64 range boundaries for power-of-two exponent extraction. */
const MIN_FAST_YD: number = 1 / 2_147_483_648; // 2^-31
const MAX_FAST_YD: number = 4_294_967_296; // 2^32

/**
 * Evaluate `yd^(-1/6)` for positive `yd` using exact power-of-two range
 * reduction onto `[1, 2)` and a 32-segment cubic Hermite spline.
 *
 * Analytical error bound on `[2^-31, 2^32)`: relative error `<= 3.73e-9`
 * (`(1/32)^4 / 384 * (1729 / 1296) / 2^(-1/6)`). Falls back to exact
 * `AutoMovieGeometryMath.pow` outside `[2^-31, 2^32)`.
 */
export function evaluateNegSixthHermite(yd: number): number {
  if (yd < MIN_FAST_YD || yd >= MAX_FAST_YD)
    return AutoMovieGeometryMath.pow(yd, -1 / 6);
  let m: number = yd;
  let e: number = 0;
  if (m >= 65_536) {
    m *= 1 / 65_536;
    e += 16;
  } else if (m < 1 / 32_768) {
    m *= 65_536;
    e -= 16;
  }
  if (m >= 256) {
    m *= 1 / 256;
    e += 8;
  } else if (m < 1 / 128) {
    m *= 256;
    e -= 8;
  }
  if (m >= 16) {
    m *= 1 / 16;
    e += 4;
  } else if (m < 1 / 8) {
    m *= 16;
    e -= 4;
  }
  if (m >= 4) {
    m *= 0.25;
    e += 2;
  } else if (m < 0.5) {
    m *= 4;
    e -= 2;
  }
  if (m >= 2) {
    m *= 0.5;
    e += 1;
  } else if (m < 1) {
    m *= 2;
    e -= 1;
  }
  const scaled: number = (m - 1) * HLG_HERMITE.segments;
  const index: number = Math.min(HLG_HERMITE.segments - 1, Math.floor(scaled));
  const t: number = scaled - index;
  const base: number = index * 4;
  const coeffs: Float64Array = HLG_HERMITE.negSixthCoeffs;
  const mantissa: number =
    ((coeffs[base]! * t + coeffs[base + 1]!) * t + coeffs[base + 2]!) * t +
    coeffs[base + 3]!;
  return mantissa * HLG_HERMITE.pow2NegSixth[e - HLG_HERMITE.minExponent]!;
}
