import { test_engine_math_srgb_hex as verify } from "../../../../../packages/engine/src/math/test_engine_math_srgb_hex.test";

/**
 * SRGB decoding and quantized encoding follow the declared piecewise transfer
 * curves, with independently calculated channel values and refusal boundaries.
 *
 * Scenarios:
 *
 * 1. `#000000` and `#ffffff` decode to exact `0` and `1`, the two values where an
 *    approximate curve is still allowed to look right, and they re-encode to
 *    themselves.
 * 2. `#7d828c`, the swatch that split one production's roof in two, decodes to the
 *    standard's `0.2051 / 0.2232 / 0.2623` rather than the transcribed `0.4902
 *    / 0.5098 / 0.5490`, and `#808080` decodes to `0.2159` rather than
 *    `0.5020`.
 * 3. The decode's piecewise split is exercised on both sides: byte `10` sits below
 *    the `0.04045` breakpoint and takes the `/ 12.92` segment, byte `11` sits
 *    above it and takes the power segment, and the two agree at the breakpoint
 *    itself to within `1e-8`.
 * 4. The encode's piecewise split is exercised the same way: linear `0.001` takes
 *    the `* 12.92` segment while `0.5` takes the power segment, and the values
 *    straddling the `0.0031308` breakpoint land on one byte.
 * 5. All 256 grayscale channel values round-trip exactly through decode and
 *    encode; arbitrary linear triples remain subject to eight-bit
 *    quantization.
 * 6. A mixed-case swatch returns its lowercase label and alpha `1`; these
 *    observations do not distinguish re-encoding from lowercasing the input.
 * 7. Components outside `[0, 1]` clamp to the gamut ends because eight bits cannot
 *    state light the display cannot emit.
 * 8. A malformed swatch is refused rather than decoded: a missing `#`, five
 *    digits, eight digits, a non-hexadecimal digit, and the empty string.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers the sRGB transfer branches, quantized round trips, gamut handling and invalid encoded input.
 * @evidence contracts/development/testing.md#behavioral-verification Calls both public conversion directions. It checks adjacent bytes around the decode boundary, literal encoding values, all grayscale round trips and malformed strings.
 * @evidence contracts/development/testing.md#independent-expectations The declared piecewise equations give the fixed roof and grey values and hand-calculated output bytes. Clamping fixes the gamut endpoints.
 */
export function test_engine_math_srgb_hex(): void {
  verify();
}
