import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Number of uniform cubic Hermite segments over `[1, 2]`. */
const SEGMENTS: number = 32;

/** Minimum exponent supported by the `2^(-e/6)` table. */
const MIN_EXPONENT: number = -31;

/** Maximum exponent supported by the `2^(-e/6)` table. */
const MAX_EXPONENT: number = 31;

/**
 * Immutable cubic Hermite polynomial tables for Rec. ITU-R BT.2100-2 HLG
 * evaluation over binary64 mantissas `m in [1, 2)` and exponents `e in [-31, 31]`.
 *
 * Each segment `i in [0, 31]` covers `[1 + i/32, 1 + (i+1)/32]` with local
 * parameter `t = (m - 1) * 32 - i in [0, 1]` and stores four Horner
 * coefficients `(a, b, c, d)` for `((a * t + b) * t + c) * t + d`.
 *
 * Analytical error bounds (cubic Hermite remainder `h^4 / 384 * max |f^(4)|`,
 * `h = 1 / 32`):
 * - `g(m) = m^(-1/6)`: `max_{[1,2]} |g^(4)| = 1729 / 1296`, absolute error
 *   `<= 3.32e-9`, relative error `<= 3.73e-9`.
 * - `ln(m)`: `max_{[1,2]} |ln^(4)| = 6`, absolute error `<= 1.50e-8`, scaled by
 *   HLG constant `a = 0.17883277`: `<= 2.67e-9`.
 *
 * @reference Rec. ITU-R BT.2100-2, table 5.
 */
export const HLG_HERMITE: Readonly<{
  readonly segments: number;
  readonly minExponent: number;
  readonly maxExponent: number;
  readonly ln2: number;
  readonly pow2NegSixth: Float64Array;
  readonly negSixthCoeffs: Float64Array;
  readonly lnCoeffs: Float64Array;
}> = buildHlgHermite();

function buildHlgHermite(): {
  readonly segments: number;
  readonly minExponent: number;
  readonly maxExponent: number;
  readonly ln2: number;
  readonly pow2NegSixth: Float64Array;
  readonly negSixthCoeffs: Float64Array;
  readonly lnCoeffs: Float64Array;
} {
  const pow2NegSixth: Float64Array = new Float64Array(
    MAX_EXPONENT - MIN_EXPONENT + 1,
  );
  for (let e: number = MIN_EXPONENT; e <= MAX_EXPONENT; ++e)
    pow2NegSixth[e - MIN_EXPONENT] = AutoMovieGeometryMath.pow(2, -e / 6);

  const negSixthCoeffs: Float64Array = buildUnitHermite(
    SEGMENTS,
    (m: number): number => AutoMovieGeometryMath.pow(m, -1 / 6),
    (m: number): number => (-1 / 6) * AutoMovieGeometryMath.pow(m, -7 / 6),
  );
  const lnCoeffs: Float64Array = buildUnitHermite(
    SEGMENTS,
    (m: number): number => AutoMovieGeometryMath.log(m),
    (m: number): number => 1 / m,
  );

  return {
    segments: SEGMENTS,
    minExponent: MIN_EXPONENT,
    maxExponent: MAX_EXPONENT,
    ln2: AutoMovieGeometryMath.log(2),
    pow2NegSixth,
    negSixthCoeffs,
    lnCoeffs,
  };
}

/**
 * Build `4 * segments` Horner cubic Hermite coefficients over `[1, 2]`.
 *
 * For knot values `y0, y1` and scaled slopes `d0 = h * f'(x0)`, `d1 = h * f'(x1)`,
 * `H(t) = (2(y0 - y1) + d0 + d1) t^3 + (3(y1 - y0) - 2 d0 - d1) t^2 + d0 t + y0`.
 */
function buildUnitHermite(
  segments: number,
  value: (x: number) => number,
  slope: (x: number) => number,
): Float64Array {
  const h: number = 1 / segments;
  const coeffs: Float64Array = new Float64Array(segments * 4);
  let y0: number = value(1);
  let d0: number = h * slope(1);
  for (let i: number = 0; i < segments; ++i) {
    const x1: number = 1 + (i + 1) * h;
    const y1: number = value(x1);
    const d1: number = h * slope(x1);
    const base: number = i * 4;
    coeffs[base] = 2 * (y0 - y1) + d0 + d1;
    coeffs[base + 1] = 3 * (y1 - y0) - 2 * d0 - d1;
    coeffs[base + 2] = d0;
    coeffs[base + 3] = y0;
    y0 = y1;
    d0 = d1;
  }
  return coeffs;
}
