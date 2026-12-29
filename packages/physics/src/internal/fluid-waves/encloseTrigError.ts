import { lowerSum } from "../clearance/lowerSum";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { lowerProduct } from "./lowerProduct";

/**
 * Independently enclose `|storedSine - sin(angle)|` (written to `out[0]`) and, when
 * `storedCosine !== null`, `|storedCosine - cos(angle)|` (written to `out[1]`) sharing one
 * directed-interval reduction `angle - n * (π/2)` and squared remainder over `[-0.8, 0.8]`.
 *
 * Returns `false` when the quadrant is unrepresentable, the reduced remainder exceeds `0.8`,
 * or a stored value lies outside `[-1, 1]`. Preserves exact `(0, 1)` at `angle === 0`.
 */
export function encloseTrigError(
  angle: number,
  storedSine: number | null,
  storedCosine: number | null,
  out: Float64Array,
): boolean {
  if (storedSine !== null && !(Math.abs(storedSine) <= 1)) return false;
  if (storedCosine !== null && !(Math.abs(storedCosine) <= 1)) return false;
  if (angle === 0) {
    if (storedSine !== null) out[0] = Math.abs(storedSine);
    if (storedCosine !== null) out[1] = Math.abs(storedCosine - 1);
    return true;
  }
  if (!(Math.abs(angle) < MAX_CERTIFIED_ANGLE)) return false;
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
  if (!(rAbs <= 0.8)) return false;

  const r2Lo: number =
    rLo >= 0
      ? lowerProduct(rLo, rLo)
      : rHi <= 0
        ? lowerProduct(-rHi, -rHi)
        : 0;
  const r2Hi: number = upperProduct(rAbs, rAbs);

  const q: number = ((n % 4) + 4) % 4;
  const needSinPoly: boolean =
    (storedSine !== null && (q === 0 || q === 2)) ||
    (storedCosine !== null && (q === 1 || q === 3));
  const needCosPoly: boolean =
    (storedSine !== null && (q === 1 || q === 3)) ||
    (storedCosine !== null && (q === 0 || q === 2));

  let sinLo: number = 0;
  let sinHi: number = 0;
  if (needSinPoly) {
    let pLo: number = INV_FACT_15_LO;
    let pHi: number = INV_FACT_15_HI;
    for (let k: number = 0; k < SIN_COEFFS_LO.length; ++k) {
      const mLo: number = mulNonnegLo(r2Lo, r2Hi, pLo, pHi);
      const mHi: number = mulNonnegHi(r2Lo, r2Hi, pHi);
      pLo = lowerSum(SIN_COEFFS_LO[k]!, -mHi);
      pHi = upperSum(SIN_COEFFS_HI[k]!, -mLo);
    }
    let sLo: number;
    let sHi: number;
    if (pLo >= 0) {
      sLo = rLo >= 0 ? lowerProduct(rLo, pLo) : -upperProduct(-rLo, pHi);
      sHi = rHi >= 0 ? upperProduct(rHi, pHi) : -lowerProduct(-rHi, pLo);
    } else {
      sLo = mulIntervalLo(rLo, rHi, pLo, pHi);
      sHi = mulIntervalHi(rLo, rHi, pLo, pHi);
    }
    const rem: number = upperProduct(upperPow(rAbs, 17), INV_FACT_17_HI);
    sinLo = Math.max(-1, lowerSum(sLo, -rem));
    sinHi = Math.min(1, upperSum(sHi, rem));
  }

  let cosLo: number = 0;
  let cosHi: number = 0;
  if (needCosPoly) {
    let pLo: number = INV_FACT_16_LO;
    let pHi: number = INV_FACT_16_HI;
    for (let k: number = 0; k < COS_COEFFS_LO.length; ++k) {
      const mLo: number = mulNonnegLo(r2Lo, r2Hi, pLo, pHi);
      const mHi: number = mulNonnegHi(r2Lo, r2Hi, pHi);
      pLo = lowerSum(COS_COEFFS_LO[k]!, -mHi);
      pHi = upperSum(COS_COEFFS_HI[k]!, -mLo);
    }
    const rem: number = upperProduct(upperPow(rAbs, 18), INV_FACT_18_HI);
    cosLo = Math.max(-1, lowerSum(pLo, -rem));
    cosHi = Math.min(1, upperSum(pHi, rem));
  }

  let aSinLo: number;
  let aSinHi: number;
  let aCosLo: number;
  let aCosHi: number;
  if (q === 0) {
    aSinLo = sinLo; aSinHi = sinHi;
    aCosLo = cosLo; aCosHi = cosHi;
  } else if (q === 1) {
    aSinLo = cosLo; aSinHi = cosHi;
    aCosLo = -sinHi; aCosHi = -sinLo;
  } else if (q === 2) {
    aSinLo = -sinHi; aSinHi = -sinLo;
    aCosLo = -cosHi; aCosHi = -cosLo;
  } else {
    aSinLo = -cosHi; aSinHi = -cosLo;
    aCosLo = sinLo; aCosHi = sinHi;
  }
  if (storedSine !== null) {
    out[0] = Math.max(upperSum(storedSine, -aSinLo), upperSum(aSinHi, -storedSine));
  }
  if (storedCosine !== null) {
    out[1] = Math.max(
      upperSum(storedCosine, -aCosLo),
      upperSum(aCosHi, -storedCosine),
    );
  }
  return true;
}

function mulNonnegLo(aLo: number, aHi: number, bLo: number, bHi: number): number {
  if (bLo >= 0) return lowerProduct(aLo, bLo);
  if (bHi <= 0) return -upperProduct(aHi, -bLo);
  return -upperProduct(aHi, -bLo);
}

function mulNonnegHi(aLo: number, aHi: number, bHi: number): number {
  if (bHi >= 0) return upperProduct(aHi, bHi);
  return -lowerProduct(aLo, -bHi);
}

function signedProdLo(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return (a > 0) === (b > 0)
    ? lowerProduct(Math.abs(a), Math.abs(b))
    : -upperProduct(Math.abs(a), Math.abs(b));
}

function signedProdHi(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return (a > 0) === (b > 0)
    ? upperProduct(Math.abs(a), Math.abs(b))
    : -lowerProduct(Math.abs(a), Math.abs(b));
}

function mulIntervalLo(aLo: number, aHi: number, bLo: number, bHi: number): number {
  return Math.min(
    signedProdLo(aLo, bLo),
    signedProdLo(aLo, bHi),
    signedProdLo(aHi, bLo),
    signedProdLo(aHi, bHi),
  );
}

function mulIntervalHi(aLo: number, aHi: number, bLo: number, bHi: number): number {
  return Math.max(
    signedProdHi(aLo, bLo),
    signedProdHi(aLo, bHi),
    signedProdHi(aHi, bLo),
    signedProdHi(aHi, bHi),
  );
}

function upperPow(base: number, exp: number): number {
  let result: number = 1;
  let factor: number = base;
  let e: number = exp;
  while (e > 0) {
    if ((e & 1) !== 0) result = upperProduct(result, factor);
    e >>= 1;
    if (e > 0) factor = upperProduct(factor, factor);
  }
  return result;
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

const INV_FACT_15_LO: number = 7.647163731819816e-13;
const INV_FACT_15_HI: number = 7.647163731819817e-13;
const INV_FACT_16_LO: number = 4.779477332387385e-14;
const INV_FACT_16_HI: number = 4.779477332387386e-14;
const INV_FACT_17_HI: number = 2.811457254345521e-15;
const INV_FACT_18_HI: number = 1.5619206968586228e-16;

const SIN_COEFFS_LO: readonly number[] = [
  1.6059043836821613e-10,
  2.5052108385441717e-8,
  0.000002755731922398589,
  0.0001984126984126984,
  0.008333333333333333,
  0.16666666666666666,
  1,
];
const SIN_COEFFS_HI: readonly number[] = [
  1.6059043836821616e-10,
  2.505210838544172e-8,
  0.0000027557319223985893,
  0.00019841269841269844,
  0.008333333333333335,
  0.16666666666666669,
  1,
];

const COS_COEFFS_LO: readonly number[] = [
  1.1470745597729725e-11,
  2.0876756987868096e-9,
  2.755731922398589e-7,
  0.0000248015873015873,
  0.0013888888888888887,
  0.041666666666666664,
  0.5,
  1,
];
const COS_COEFFS_HI: readonly number[] = [
  1.1470745597729726e-11,
  2.08767569878681e-9,
  2.7557319223985894e-7,
  0.000024801587301587305,
  0.001388888888888889,
  0.04166666666666667,
  0.5,
  1,
];
