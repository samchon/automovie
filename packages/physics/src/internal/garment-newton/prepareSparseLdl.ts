/*
 * Ported from QDLDL, https://github.com/osqp/qdldl.
 * Copyright 2018, Paul Goulart, Bartolomeo Stellato, Goran Banjac, The OSQP developers
 * Licensed under the Apache License, Version 2.0.
 * http://www.apache.org/licenses/LICENSE-2.0
 */

/**
 * Factor symmetric matrices of one sparsity pattern as `L D L^T`.
 *
 * QDLDL af62a6f2 (Apache-2.0), `src/qdldl.c`, `QDLDL_etree`,
 * `QDLDL_factor` and `QDLDL_solve`. The pattern is the upper triangle by
 * compressed columns, with every diagonal entry. The source returns the
 * number of positive pivots. A matrix is positive definite when all are.
 */
export function prepareSparseLdl(
  n: number,
  ap: Int32Array,
  ai: Int32Array,
): {
  /** Factor the values, or return false when they are not positive definite. */
  factor: (ax: Float64Array) => boolean;
  /** Solve in place with the last factor. */
  solve: (x: Float64Array) => void;
} {
  const work: Int32Array = new Int32Array(n);
  const counts: Int32Array = new Int32Array(n);
  const tree: Int32Array = new Int32Array(n).fill(-1);
  for (let j: number = 0; j < n; ++j) {
    work[j] = j;
    for (let p: number = ap[j]!; p < ap[j + 1]!; ++p) {
      let i: number = ai[p]!;
      while (work[i] !== j) {
        if (tree[i] === -1) tree[i] = j;
        ++counts[i]!;
        work[i] = j;
        i = tree[i]!;
      }
    }
  }
  const lp: Int32Array = new Int32Array(n + 1);
  for (let i: number = 0; i < n; ++i) lp[i + 1] = lp[i]! + counts[i]!;
  const li: Int32Array = new Int32Array(lp[n]!);
  const lx: Float64Array = new Float64Array(lp[n]!);
  const d: Float64Array = new Float64Array(n);
  const inverse: Float64Array = new Float64Array(n);
  const marks: Uint8Array = new Uint8Array(n);
  const row: Int32Array = new Int32Array(n);
  const path: Int32Array = new Int32Array(n);
  const next: Int32Array = new Int32Array(n);
  const y: Float64Array = new Float64Array(n);
  return {
    factor: (ax): boolean => {
      let positive: number = 0;
      for (let i: number = 0; i < n; ++i) {
        marks[i] = 0;
        y[i] = 0;
        d[i] = 0;
        next[i] = lp[i]!;
      }
      for (let k: number = 0; k < n; ++k) {
        let size: number = 0;
        const pEnd: number = ap[k + 1]!;
        for (let p: number = ap[k]!; p < pEnd; ++p) {
          const b: number = ai[p]!;
          if (b === k) {
            d[k] = ax[p]!;
            continue;
          }
          y[b] = ax[p]!;
          let at: number = b;
          let length: number = 0;
          while (at !== -1 && at < k && marks[at] === 0) {
            marks[at] = 1;
            path[length++] = at;
            at = tree[at]!;
          }
          while (length) row[size++] = path[--length]!;
        }
        let pivot: number = d[k]!;
        while (size) {
          const c: number = row[--size]!;
          const end: number = next[c]!;
          const value: number = y[c]!;
          for (let j: number = lp[c]!; j < end; ++j)
            y[li[j]!]! -= lx[j]! * value;
          li[end] = k;
          const factor: number = value * inverse[c]!;
          lx[end] = factor;
          pivot -= value * factor;
          next[c] = end + 1;
          y[c] = 0;
          marks[c] = 0;
        }
        d[k] = pivot;
        if (pivot === 0) return false;
        if (pivot > 0) ++positive;
        inverse[k] = 1 / pivot;
      }
      return positive === n;
    },
    solve: (x): void => {
      for (let i: number = 0; i < n; ++i) {
        const value: number = x[i]!;
        const end: number = lp[i + 1]!;
        for (let j: number = lp[i]!; j < end; ++j) x[li[j]!]! -= lx[j]! * value;
      }
      for (let i: number = 0; i < n; ++i) x[i]! *= inverse[i]!;
      for (let i: number = n - 1; i >= 0; --i) {
        let value: number = x[i]!;
        const end: number = lp[i + 1]!;
        for (let j: number = lp[i]!; j < end; ++j) value -= lx[j]! * x[li[j]!]!;
        x[i] = value;
      }
    },
  };
}
