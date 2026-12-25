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
    for (let i: number = 0; i < 16; ++i) lu[i] = src[i]!;
    piv[0] = 0;
    piv[1] = 1;
    piv[2] = 2;
    piv[3] = 3;
    let carried: number = 1;
    for (let col: number = 0; col < 4; ++col) {
      let best: number = col;
      let bestAbs: number = Math.abs(lu[col * 4 + col]!);
      for (let row: number = col + 1; row < 4; ++row) {
        const cand: number = Math.abs(lu[row * 4 + col]!);
        if (cand > bestAbs) {
          bestAbs = cand;
          best = row;
        }
      }
      const leadOff: number = best * 4;
      let taken: number = 0;
      for (let prior: number = 0; prior < col; ++prior)
        taken += Math.abs(lu[leadOff + prior]! * lu[prior * 4 + col]!);
      const reach: number = Math.abs(lu[leadOff + col]!);
      const gate: number = PIVOT_ROUNDING * (taken * carried);
      if (!(reach > gate && reach < Infinity)) return false;
      carried = Math.max(carried, taken / reach);
      if (best !== col) {
        const colOff: number = col * 4;
        for (let k: number = 0; k < 4; ++k) {
          const tmp: number = lu[colOff + k]!;
          lu[colOff + k] = lu[leadOff + k]!;
          lu[leadOff + k] = tmp;
        }
        const pTmp: number = piv[col]!;
        piv[col] = piv[best]!;
        piv[best] = pTmp;
      }
      const diagOff: number = col * 4;
      const diag: number = lu[diagOff + col]!;
      for (let row: number = col + 1; row < 4; ++row) {
        const rowOff: number = row * 4;
        const factor: number = lu[rowOff + col]! / diag;
        lu[rowOff + col] = factor;
        for (let k: number = col + 1; k < 4; ++k)
          lu[rowOff + k]! -= factor * lu[diagOff + k]!;
      }
    }
    return true;
  },

  /** Solve `A * out = rhs` using factored `(lu, piv)` in place with zero allocations. */
  solve4x4(lu: Float64Array, piv: Int32Array, rhs: Float64Array, out: Float64Array): void {
    out[0] = rhs[piv[0]!]!;
    out[1] = rhs[piv[1]!]!;
    out[2] = rhs[piv[2]!]!;
    out[3] = rhs[piv[3]!]!;
    out[1]! -= lu[4]! * out[0]!;
    out[2]! -= lu[8]! * out[0]! + lu[9]! * out[1]!;
    out[3]! -= lu[12]! * out[0]! + lu[13]! * out[1]! + lu[14]! * out[2]!;
    out[3] = out[3]! / lu[15]!;
    out[2] = (out[2]! - lu[11]! * out[3]!) / lu[10]!;
    out[1] = (out[1]! - lu[6]! * out[2]! - lu[7]! * out[3]!) / lu[5]!;
    out[0] = (out[0]! - lu[1]! * out[1]! - lu[2]! * out[2]! - lu[3]! * out[3]!) / lu[0]!;
  },

  /** Solve `A^T * out = rhs` using factored `(lu, piv)` in place with scratch `tmp` and zero allocations. */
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
    tmp[0] = c0;
    tmp[1] = c1;
    tmp[2] = c2;
    tmp[3] = c3;
    // L^T z = y
    tmp[2]! -= lu[14]! * tmp[3]!;
    tmp[1]! -= lu[13]! * tmp[3]! + lu[9]! * tmp[2]!;
    tmp[0]! -= lu[12]! * tmp[3]! + lu[8]! * tmp[2]! + lu[4]! * tmp[1]!;
    out[piv[0]!] = tmp[0]!;
    out[piv[1]!] = tmp[1]!;
    out[piv[2]!] = tmp[2]!;
    out[piv[3]!] = tmp[3]!;
  },
} as const;
