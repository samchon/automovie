import { AutoMovieGeometryMath } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { lowerProduct } from "./lowerProduct";

/**
 * Certified fast screen for `|storedCosine - cos(angle)|` on `ground.height`
 * reads only. Returns a proved upper bound (`<= 2^-27` for ordinary angles) or
 * `Infinity` when the angle lies outside the screen domain or discrepancy
 * threshold, instructing the caller to fall back to `encloseTrigError`.
 *
 * Proof for `|r| <= 0.8`, interval width `w = upperSum(rHi, -rLo) <= 2^-40`,
 * and nearest-rounding Horner degree-9 sine / degree-10 cosine `P_hat(rLo)`:
 * - Mean value theorem (`|sin'|, |cos'| <= 1`): `|f(r) - f(rLo)| <= w <= 2^-40`.
 * - Alternating Taylor tail on `|r| <= 0.8`:
 *   `|P_sin(rLo) - sin(rLo)| <= 0.8^11 / 11! < 2.16e-9`,
 *   `|P_cos(rLo) - cos(rLo)| <= 0.8^12 / 12! < 1.44e-10`.
 * - Nearest-rounding Horner + coefficient + subnormal error: `< 5e-15`.
 * - Outward discrepancy `disc <= 2^-28`:
 *   `|storedCosine - cos(angle)| <= 2^-28 + 2.16e-9 + 2^-40 + 5e-15 < 5.89e-9 < 2^-27`.
 */
export function screenTrigCosineError(
  angle: number,
  storedCosine: number,
): number {
  if (!(Math.abs(storedCosine) <= 1)) return Infinity;
  if (angle === 0) return Math.abs(storedCosine - 1);
  if (!(Math.abs(angle) < MAX_CERTIFIED_ANGLE)) return Infinity;
  const n: number = Math.round(angle * INV_PI_HALF);
  let rLo: number;
  let rHi: number;
  if (n === 0) {
    rLo = angle;
    rHi = angle;
  } else if (Math.abs(n) <= EXACT_SPLIT_MAX_N) {
    const c0: number = n * PI_HALF_C0;
    const c1: number = n * PI_HALF_C1;
    const t0Lo: number = lowerSum(angle, -c0);
    const t0Hi: number = upperSum(angle, -c0);
    const t1Lo: number = lowerSum(t0Lo, -c1);
    const t1Hi: number = upperSum(t0Hi, -c1);
    const tailLo: number =
      n >= 0 ? lowerProduct(n, PI_HALF_C2_LO) : -upperProduct(-n, PI_HALF_C2_HI);
    const tailHi: number =
      n >= 0 ? upperProduct(n, PI_HALF_C2_HI) : -lowerProduct(-n, PI_HALF_C2_LO);
    rLo = lowerSum(t1Lo, -tailHi);
    rHi = upperSum(t1Hi, -tailLo);
  } else {
    const absN: number = Math.abs(n);
    const prodLo: number =
      n >= 0 ? lowerProduct(absN, PI_HALF_LO) : -upperProduct(absN, PI_HALF_HI);
    const prodHi: number =
      n >= 0 ? upperProduct(absN, PI_HALF_HI) : -lowerProduct(absN, PI_HALF_LO);
    rLo = lowerSum(angle, -prodHi);
    rHi = upperSum(angle, -prodLo);
  }
  const rAbs: number = Math.max(Math.abs(rLo), Math.abs(rHi));
  if (!(rAbs <= 0.8)) return Infinity;
  if (n !== 0 && !(upperSum(rHi, -rLo) <= MAX_REDUCED_WIDTH)) return Infinity;

  const r2: number = rLo * rLo;
  const q: number = ((n % 4) + 4) % 4;
  let approx: number;
  if (q === 0 || q === 2) {
    const c: number =
      1 -
      r2 *
        (0.5 -
          r2 *
            (INV_FACT_4 -
              r2 * (INV_FACT_6 - r2 * (INV_FACT_8 - r2 * INV_FACT_10))));
    approx = q === 0 ? c : -c;
  } else {
    const s: number =
      rLo *
      (1 -
        r2 *
          (INV_FACT_3 -
            r2 * (INV_FACT_5 - r2 * (INV_FACT_7 - r2 * INV_FACT_9))));
    approx = q === 3 ? s : -s;
  }

  const disc: number = Math.max(
    upperSum(storedCosine, -approx),
    upperSum(approx, -storedCosine),
  );
  return disc <= MAX_DISCREPANCY ? SCREEN_BOUND : Infinity;
}

const INV_PI_HALF: number = 2 / Math.PI;
const MAX_CERTIFIED_ANGLE: number = 1e15;
const EXACT_SPLIT_MAX_N: number = 67_108_864;

const PI_HALF_C0: number = 1.5707963109016418;
const PI_HALF_C1: number = 1.5893254712295857e-8;
const PI_HALF_C2_LO: number = 6.123233995736765e-17;
const PI_HALF_C2_HI: number = 6.123233995736767e-17;
const PI_HALF_LO: number = 1.5707963267948966;
const PI_HALF_HI: number = 1.5707963267948968;

const MAX_REDUCED_WIDTH: number = AutoMovieGeometryMath.pow(2, -40);
const MAX_DISCREPANCY: number = AutoMovieGeometryMath.pow(2, -28);
const SCREEN_BOUND: number = AutoMovieGeometryMath.pow(2, -27);

const INV_FACT_3: number = 1 / 6;
const INV_FACT_4: number = 1 / 24;
const INV_FACT_5: number = 1 / 120;
const INV_FACT_6: number = 1 / 720;
const INV_FACT_7: number = 1 / 5040;
const INV_FACT_8: number = 1 / 40320;
const INV_FACT_9: number = 1 / 362880;
const INV_FACT_10: number = 1 / 3628800;
