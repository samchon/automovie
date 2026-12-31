import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

const FRACTION_MASK: bigint = (1n << 52n) - 1n;
const IMPLICIT_BIT: bigint = 1n << 52n;
// Synchronous 8-byte word scratch for zero-allocation IEEE-754 binary64 decomposition
// (no callbacks; completely overwritten on every call).
const WORD_VIEW: DataView = new DataView(new ArrayBuffer(8));

/**
 * Exactly sum `2^shiftExp * (initial + Σ_k (sign * a_k * (b_k ?? 1) * c_k))` in dyadic
 * integers and write its tightest directed binary64 enclosure `[lo, hi]` into `out[0..1]`.
 *
 * Applies `shiftExp` after forming the exact dyadic product so tiny amplitudes paired with
 * large wavenumbers (e.g. `2^-100 * 2^100` under `2^-1001` gradient scaling) never underflow
 * before multiplication. Allocates zero typed buffers per call. Returns `false` if any factor
 * is non-finite.
 */
export function exactDyadicSum(
  initial: number,
  count: number,
  a: Float64Array,
  b: Float64Array | null,
  c: Float64Array,
  sign: 1 | -1,
  out: Float64Array,
  shiftExp: number = 0,
): boolean {
  if (!Number.isFinite(initial)) return false;
  let sumM: bigint = 0n;
  let sumE: number = 0;

  const addDyadic = (m: bigint, e: number): void => {
    if (m === 0n) return;
    if (sumM === 0n) {
      sumM = m;
      sumE = e;
      return;
    }
    if (e < sumE) {
      sumM = (sumM << BigInt(sumE - e)) + m;
      sumE = e;
    } else {
      sumM += m << BigInt(e - sumE);
    }
  };

  if (initial !== 0) {
    const d = decompose(initial);
    addDyadic(d.significand, d.exponent);
  }
  for (let i: number = 0; i < count; ++i) {
    const va: number = a[i]!;
    const vc: number = c[i]!;
    if (va === 0 || vc === 0) continue;
    if (!Number.isFinite(va) || !Number.isFinite(vc)) return false;
    const da = decompose(va);
    const dc = decompose(vc);
    if (b === null) {
      const prodM: bigint =
        (sign === -1 ? -1n : 1n) * da.significand * dc.significand;
      addDyadic(prodM, da.exponent + dc.exponent);
    } else {
      const vb: number = b[i]!;
      if (vb === 0) continue;
      if (!Number.isFinite(vb)) return false;
      const db = decompose(vb);
      const prodM: bigint =
        (sign === -1 ? -1n : 1n) * da.significand * db.significand * dc.significand;
      addDyadic(prodM, da.exponent + db.exponent + dc.exponent);
    }
  }

  if (sumM === 0n) {
    out[0] = 0;
    out[1] = 0;
    return true;
  }
  const neg: boolean = sumM < 0n;
  const absM: bigint = neg ? -sumM : sumM;
  const scaledE: number = sumE + shiftExp;
  const mag: number = AutoMovieGeometryBinary64Operations.roundDyadicQuotient(
    { significand: absM, exponent: scaledE },
    { significand: 1n, exponent: 0 },
  );
  if (mag === Infinity) {
    if (neg) {
      out[0] = -Infinity;
      out[1] = -Number.MAX_VALUE;
    } else {
      out[0] = Number.MAX_VALUE;
      out[1] = Infinity;
    }
    return true;
  }
  if (mag === 0) {
    if (neg) {
      out[0] = -Number.MIN_VALUE;
      out[1] = 0;
    } else {
      out[0] = 0;
      out[1] = Number.MIN_VALUE;
    }
    return true;
  }
  // Compare `mag` against exact `absM * 2^scaledE` to get exact directed [lo, hi].
  const dm = decompose(mag);
  const cmp: number =
    dm.exponent >= scaledE
      ? (dm.significand << BigInt(dm.exponent - scaledE)) < absM
        ? -1
        : (dm.significand << BigInt(dm.exponent - scaledE)) > absM
          ? 1
          : 0
      : dm.significand < (absM << BigInt(scaledE - dm.exponent))
        ? -1
        : dm.significand > (absM << BigInt(scaledE - dm.exponent))
          ? 1
          : 0;
  let magLo: number = mag;
  let magHi: number = mag;
  if (cmp < 0) magHi = AutoMovieGeometryMath.adjacentFloat64(mag, true);
  else if (cmp > 0) magLo = AutoMovieGeometryMath.adjacentFloat64(mag, false);
  if (neg) {
    out[0] = -magHi;
    out[1] = -magLo;
  } else {
    out[0] = magLo;
    out[1] = magHi;
  }
  return true;
}

function decompose(value: number): { readonly significand: bigint; readonly exponent: number } {
  if (value === 0) return { significand: 0n, exponent: -1074 };
  WORD_VIEW.setFloat64(0, value);
  const bits: bigint = WORD_VIEW.getBigUint64(0);
  const biased: number = Number((bits >> 52n) & 0x7ffn);
  const fraction: bigint = bits & FRACTION_MASK;
  const significand: bigint = biased === 0 ? fraction : fraction | IMPLICIT_BIT;
  return {
    significand: bits >> 63n === 0n ? significand : -significand,
    exponent: biased === 0 ? -1074 : biased - 1075,
  };
}
