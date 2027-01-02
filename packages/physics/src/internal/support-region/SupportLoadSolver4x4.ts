/** Total force, and the moment about it. */
const ROWS: number = 4;

/** Higham rounding factor matching `preparePivotGate(4)` with `NESTED_COORDINATE_OPERATIONS = 64`. */
const PIVOT_ROUNDING: number = ((ROWS + 64) * Number.EPSILON) / 2;

/**
 * Internal 4x4 row-major partial-pivot LU factorization and forward/transpose
 * triangular solvers used by {@link prepareLoadSearch}.
 */
export const SupportLoadSolver4x4 = {
  /**
   * Factor a 4x4 row-major matrix in place by partial-pivot LU into `lu` and row permutation `piv`.
   * Mirrors `eliminateDenseRows` + `preparePivotGate(4)` with zero heap allocations.
   */
  factor4x4(src: Float64Array, lu: Float64Array, piv: Int32Array): boolean {
    let a00: number = src[0]!;
    let a01: number = src[1]!;
    let a02: number = src[2]!;
    let a03: number = src[3]!;
    let a10: number = src[4]!;
    let a11: number = src[5]!;
    let a12: number = src[6]!;
    let a13: number = src[7]!;
    let a20: number = src[8]!;
    let a21: number = src[9]!;
    let a22: number = src[10]!;
    let a23: number = src[11]!;
    let a30: number = src[12]!;
    let a31: number = src[13]!;
    let a32: number = src[14]!;
    let a33: number = src[15]!;
    let p0: number = 0;
    let p1: number = 1;
    let p2: number = 2;
    let p3: number = 3;
    let carried: number = 1;
    let tmp: number;
    let pTmp: number;

    // Column 0
    let best: number = 0;
    let bestAbs: number = Math.abs(a00);
    let cand: number = Math.abs(a10);
    if (cand > bestAbs) {
      bestAbs = cand;
      best = 1;
    }
    cand = Math.abs(a20);
    if (cand > bestAbs) {
      bestAbs = cand;
      best = 2;
    }
    cand = Math.abs(a30);
    if (cand > bestAbs) {
      bestAbs = cand;
      best = 3;
    }
    if (!(bestAbs > 0 && bestAbs < Infinity)) return false;
    if (best === 1) {
      tmp = a00; a00 = a10; a10 = tmp;
      tmp = a01; a01 = a11; a11 = tmp;
      tmp = a02; a02 = a12; a12 = tmp;
      tmp = a03; a03 = a13; a13 = tmp;
      pTmp = p0; p0 = p1; p1 = pTmp;
    } else if (best === 2) {
      tmp = a00; a00 = a20; a20 = tmp;
      tmp = a01; a01 = a21; a21 = tmp;
      tmp = a02; a02 = a22; a22 = tmp;
      tmp = a03; a03 = a23; a23 = tmp;
      pTmp = p0; p0 = p2; p2 = pTmp;
    } else if (best === 3) {
      tmp = a00; a00 = a30; a30 = tmp;
      tmp = a01; a01 = a31; a31 = tmp;
      tmp = a02; a02 = a32; a32 = tmp;
      tmp = a03; a03 = a33; a33 = tmp;
      pTmp = p0; p0 = p3; p3 = pTmp;
    }
    a10 /= a00;
    a11 -= a10 * a01;
    a12 -= a10 * a02;
    a13 -= a10 * a03;
    a20 /= a00;
    a21 -= a20 * a01;
    a22 -= a20 * a02;
    a23 -= a20 * a03;
    a30 /= a00;
    a31 -= a30 * a01;
    a32 -= a30 * a02;
    a33 -= a30 * a03;

    // Column 1
    best = 1;
    bestAbs = Math.abs(a11);
    cand = Math.abs(a21);
    if (cand > bestAbs) {
      bestAbs = cand;
      best = 2;
    }
    cand = Math.abs(a31);
    if (cand > bestAbs) {
      bestAbs = cand;
      best = 3;
    }
    let taken: number =
      best === 1
        ? Math.abs(a10 * a01)
        : best === 2
          ? Math.abs(a20 * a01)
          : Math.abs(a30 * a01);
    if (!(bestAbs > PIVOT_ROUNDING * (taken * carried) && bestAbs < Infinity))
      return false;
    let ratio: number = taken / bestAbs;
    if (ratio > carried) carried = ratio;
    if (best === 2) {
      tmp = a10; a10 = a20; a20 = tmp;
      tmp = a11; a11 = a21; a21 = tmp;
      tmp = a12; a12 = a22; a22 = tmp;
      tmp = a13; a13 = a23; a23 = tmp;
      pTmp = p1; p1 = p2; p2 = pTmp;
    } else if (best === 3) {
      tmp = a10; a10 = a30; a30 = tmp;
      tmp = a11; a11 = a31; a31 = tmp;
      tmp = a12; a12 = a32; a32 = tmp;
      tmp = a13; a13 = a33; a33 = tmp;
      pTmp = p1; p1 = p3; p3 = pTmp;
    }
    a21 /= a11;
    a22 -= a21 * a12;
    a23 -= a21 * a13;
    a31 /= a11;
    a32 -= a31 * a12;
    a33 -= a31 * a13;

    // Column 2
    best = 2;
    bestAbs = Math.abs(a22);
    cand = Math.abs(a32);
    if (cand > bestAbs) {
      bestAbs = cand;
      best = 3;
    }
    taken =
      best === 2
        ? Math.abs(a20 * a02) + Math.abs(a21 * a12)
        : Math.abs(a30 * a02) + Math.abs(a31 * a12);
    if (!(bestAbs > PIVOT_ROUNDING * (taken * carried) && bestAbs < Infinity))
      return false;
    ratio = taken / bestAbs;
    if (ratio > carried) carried = ratio;
    if (best === 3) {
      tmp = a20; a20 = a30; a30 = tmp;
      tmp = a21; a21 = a31; a31 = tmp;
      tmp = a22; a22 = a32; a32 = tmp;
      tmp = a23; a23 = a33; a33 = tmp;
      pTmp = p2; p2 = p3; p3 = pTmp;
    }
    a32 /= a22;
    a33 -= a32 * a23;

    // Column 3
    bestAbs = Math.abs(a33);
    taken =
      Math.abs(a30 * a03) + Math.abs(a31 * a13) + Math.abs(a32 * a23);
    if (!(bestAbs > PIVOT_ROUNDING * (taken * carried) && bestAbs < Infinity))
      return false;

    lu[0] = a00; lu[1] = a01; lu[2] = a02; lu[3] = a03;
    lu[4] = a10; lu[5] = a11; lu[6] = a12; lu[7] = a13;
    lu[8] = a20; lu[9] = a21; lu[10] = a22; lu[11] = a23;
    lu[12] = a30; lu[13] = a31; lu[14] = a32; lu[15] = a33;
    piv[0] = p0; piv[1] = p1; piv[2] = p2; piv[3] = p3;
    return true;
  },

  /**
   * Test a four-entry column in original row order and update the factors only on success.
   * The first three columns determine all row swaps and their multipliers.
   */
  factorLastColumn(column: Float64Array, lu: Float64Array, piv: Int32Array): boolean {
    // The pivot rows retain the products used by the first two ratio checks.
    let carried: number = 1;
    let ratio: number = Math.abs(lu[4]! * lu[1]!) / Math.abs(lu[5]!);
    if (ratio > carried) carried = ratio;
    ratio = (Math.abs(lu[8]! * lu[2]!) + Math.abs(lu[9]! * lu[6]!)) / Math.abs(lu[10]!);
    if (ratio > carried) carried = ratio;

    const a03: number = column[piv[0]!]!;
    const a13: number = column[piv[1]!]! - lu[4]! * a03;
    const a23: number = column[piv[2]!]! - lu[8]! * a03 - lu[9]! * a13;
    const a33: number =
      column[piv[3]!]! - lu[12]! * a03 - lu[13]! * a13 - lu[14]! * a23;
    const bestAbs: number = Math.abs(a33);
    const taken: number =
      Math.abs(lu[12]! * a03) + Math.abs(lu[13]! * a13) + Math.abs(lu[14]! * a23);
    // Elimination can overflow the last pivot even with finite inputs.
    if (bestAbs > PIVOT_ROUNDING * (taken * carried) && bestAbs < Infinity) {
      lu[3] = a03;
      lu[7] = a13;
      lu[11] = a23;
      lu[15] = a33;
      return true;
    }
    return false;
  },

  /** Solve `A * out = rhs` using factored `(lu, piv)` with zero allocations (safe when `out === rhs`). */
  solve4x4(
    lu: Float64Array,
    piv: Int32Array,
    rhs: Float64Array,
    out: Float64Array,
  ): void {
    const b0: number = rhs[piv[0]!]!;
    const b1: number = rhs[piv[1]!]!;
    const b2: number = rhs[piv[2]!]!;
    const b3: number = rhs[piv[3]!]!;
    const y0: number = b0;
    const y1: number = b1 - lu[4]! * y0;
    const y2: number = b2 - lu[8]! * y0 - lu[9]! * y1;
    const y3: number = b3 - lu[12]! * y0 - lu[13]! * y1 - lu[14]! * y2;
    const x3: number = y3 / lu[15]!;
    const x2: number = (y2 - lu[11]! * x3) / lu[10]!;
    const x1: number = (y1 - lu[6]! * x2 - lu[7]! * x3) / lu[5]!;
    const x0: number = (y0 - lu[1]! * x1 - lu[2]! * x2 - lu[3]! * x3) / lu[0]!;
    out[0] = x0;
    out[1] = x1;
    out[2] = x2;
    out[3] = x3;
  },

  /** Solve `A^T * out = rhs` using factored `(lu, piv)` with scratch `tmp` and zero allocations (safe when `out === rhs`). */
  solve4x4Transposed(
    lu: Float64Array,
    piv: Int32Array,
    rhs: Float64Array,
    tmp: Float64Array,
    out: Float64Array,
  ): void {
    const c0: number = rhs[0]! / lu[0]!;
    const c1: number = (rhs[1]! - lu[1]! * c0) / lu[5]!;
    const c2: number = (rhs[2]! - lu[2]! * c0 - lu[6]! * c1) / lu[10]!;
    const c3: number = (rhs[3]! - lu[3]! * c0 - lu[7]! * c1 - lu[11]! * c2) / lu[15]!;
    const t3: number = c3;
    const t2: number = c2 - lu[14]! * t3;
    const t1: number = c1 - lu[13]! * t3 - lu[9]! * t2;
    const t0: number = c0 - lu[12]! * t3 - lu[8]! * t2 - lu[4]! * t1;
    tmp[0] = t0;
    tmp[1] = t1;
    tmp[2] = t2;
    tmp[3] = t3;
    out[piv[0]!] = t0;
    out[piv[1]!] = t1;
    out[piv[2]!] = t2;
    out[piv[3]!] = t3;
  },
} as const;
