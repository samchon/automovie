import { HLG_HERMITE } from "./HLG_HERMITE";

/** HLG OETF constants (Rec. ITU-R BT.2100-2 Table 5). */
const HLG_A: number = 0.17883277;
const HLG_B: number = 0.28466892;
const HLG_C: number = 0.55991073;

/**
 * Evaluate the Rec. ITU-R BT.2100-2 Table 5 HLG opto-electronic transfer
 * function on `signal in [0, 1]` using exact IEEE-754 `Math.sqrt` on `[0, 1/12]`
 * and a 32-segment cubic Hermite spline for `ln(12 * signal - 0.28466892)` over
 * exact power-of-two reduction onto `[1, 2)`.
 *
 * Analytical absolute error bound on `[0, 1]`: `<= 2.67e-9`
 * (`0.17883277 * (1/32)^4 / 384 * 6`).
 *
 * @reference Rec. ITU-R BT.2100-2, table 5.
 */
export function evaluateHlgOetfHermite(signal: number): number {
  if (signal <= 0) return 0;
  if (signal <= 1 / 12) return Math.sqrt(3 * signal);
  const u: number = 12 * signal - HLG_B;
  let m: number = u;
  let e: number = 0;
  if (m >= 8) {
    m *= 0.125;
    e = 3;
  } else if (m >= 4) {
    m *= 0.25;
    e = 2;
  } else if (m >= 2) {
    m *= 0.5;
    e = 1;
  } else if (m < 1) {
    m *= 2;
    e = -1;
  }
  const scaled: number = (m - 1) * HLG_HERMITE.segments;
  const index: number = Math.min(HLG_HERMITE.segments - 1, Math.floor(scaled));
  const t: number = scaled - index;
  const base: number = index * 4;
  const coeffs: Float64Array = HLG_HERMITE.lnCoeffs;
  const lnM: number =
    ((coeffs[base]! * t + coeffs[base + 1]!) * t + coeffs[base + 2]!) * t +
    coeffs[base + 3]!;
  return HLG_A * (lnM + e * HLG_HERMITE.ln2) + HLG_C;
}
