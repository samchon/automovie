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
      // Eliminating with far places can overflow a pivot, which then resolves nothing.
      const resolves: boolean = reach > gate && reach < Infinity;
      if (!resolves) return false;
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
