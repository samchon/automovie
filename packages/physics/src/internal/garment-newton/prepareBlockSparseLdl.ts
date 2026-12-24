/*
 * Ported from QDLDL, https://github.com/osqp/qdldl.
 * Copyright 2018, Paul Goulart, Bartolomeo Stellato, Goran Banjac, The OSQP developers
 * Licensed under the Apache License, Version 2.0.
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Changed: the entries are 3x3 particle blocks over compressed block columns.
 */

/**
 * Factor symmetric 3-by-3 block-sparse matrices of one block sparsity pattern
 * as `L D L^T`, where `L` is block unit-lower-triangular and `D` is block
 * diagonal with symmetric 3-by-3 blocks.
 *
 * The input pattern `(bp, bi)` is the upper block triangle by compressed block
 * columns, with every diagonal block `bi[p] === k` present. Each block `p`
 * occupies 9 row-major entries `bx[9 * p .. 9 * p + 8]`.
 */
export function prepareBlockSparseLdl(
  m: number,
  bp: Int32Array,
  bi: Int32Array,
): {
  /** Factor the packed 3x3 block values, or return false when not positive definite. */
  factor: (bx: Float64Array) => boolean;
  /** Solve `A x = side` in place (length `3 * m`) with the last factor. */
  solve: (x: Float64Array) => void;
} {
  const work: Int32Array = new Int32Array(m);
  const counts: Int32Array = new Int32Array(m);
  const tree: Int32Array = new Int32Array(m).fill(-1);
  for (let j: number = 0; j < m; ++j) {
    work[j] = j;
    const pEnd: number = bp[j + 1]!;
    for (let p: number = bp[j]!; p < pEnd; ++p) {
      let i: number = bi[p]!;
      while (work[i] !== j) {
        if (tree[i] === -1) tree[i] = j;
        ++counts[i]!;
        work[i] = j;
        i = tree[i]!;
      }
    }
  }
  const lp: Int32Array = new Int32Array(m + 1);
  for (let i: number = 0; i < m; ++i) lp[i + 1] = lp[i]! + counts[i]!;
  const nnzL: number = lp[m]!;
  const li: Int32Array = new Int32Array(nnzL);
  const li9: Int32Array = new Int32Array(nnzL);
  const lx: Float64Array = new Float64Array(9 * nnzL);
  // Symmetric 3x3 inverse of each diagonal pivot block: [00, 10, 11, 20, 21, 22].
  const invD: Float64Array = new Float64Array(6 * m);
  const marks: Uint8Array = new Uint8Array(m);
  const row: Int32Array = new Int32Array(m);
  const path: Int32Array = new Int32Array(m);
  const next: Int32Array = new Int32Array(m);
  const y: Float64Array = new Float64Array(9 * m);

  return {
    factor: (bx): boolean => {
      marks.fill(0);
      y.fill(0);
      for (let i: number = 0; i < m; ++i) next[i] = lp[i]!;
      for (let k: number = 0; k < m; ++k) {
        let size: number = 0;
        let p00: number = 0;
        let p10: number = 0;
        let p11: number = 0;
        let p20: number = 0;
        let p21: number = 0;
        let p22: number = 0;
        const pEnd: number = bp[k + 1]!;
        for (let p: number = bp[k]!; p < pEnd; ++p) {
          const b: number = bi[p]!;
          const p9: number = 9 * p;
          if (b === k) {
            p00 = bx[p9]!;
            p10 = bx[p9 + 3]!;
            p11 = bx[p9 + 4]!;
            p20 = bx[p9 + 6]!;
            p21 = bx[p9 + 7]!;
            p22 = bx[p9 + 8]!;
            continue;
          }
          const b9: number = 9 * b;
          y[b9] = bx[p9]!;
          y[b9 + 1] = bx[p9 + 1]!;
          y[b9 + 2] = bx[p9 + 2]!;
          y[b9 + 3] = bx[p9 + 3]!;
          y[b9 + 4] = bx[p9 + 4]!;
          y[b9 + 5] = bx[p9 + 5]!;
          y[b9 + 6] = bx[p9 + 6]!;
          y[b9 + 7] = bx[p9 + 7]!;
          y[b9 + 8] = bx[p9 + 8]!;
          let at: number = b;
          let length: number = 0;
          while (at !== -1 && at < k && marks[at] === 0) {
            marks[at] = 1;
            path[length++] = at;
            at = tree[at]!;
          }
          while (length) row[size++] = path[--length]!;
        }
        while (size) {
          const c: number = row[--size]!;
          const end: number = next[c]!;
          const c9: number = 9 * c;
          const v00: number = y[c9]!;
          const v01: number = y[c9 + 1]!;
          const v02: number = y[c9 + 2]!;
          const v10: number = y[c9 + 3]!;
          const v11: number = y[c9 + 4]!;
          const v12: number = y[c9 + 5]!;
          const v20: number = y[c9 + 6]!;
          const v21: number = y[c9 + 7]!;
          const v22: number = y[c9 + 8]!;
          const startJ: number = lp[c]!;
          for (
            let j: number = startJ, l9: number = 9 * startJ;
            j < end;
            ++j, l9 += 9
          ) {
            const r9: number = li9[j]!;
            const l0: number = lx[l9]!;
            const l1: number = lx[l9 + 1]!;
            const l2: number = lx[l9 + 2]!;
            y[r9]! -= l0 * v00 + l1 * v10 + l2 * v20;
            y[r9 + 1]! -= l0 * v01 + l1 * v11 + l2 * v21;
            y[r9 + 2]! -= l0 * v02 + l1 * v12 + l2 * v22;
            const l3: number = lx[l9 + 3]!;
            const l4: number = lx[l9 + 4]!;
            const l5: number = lx[l9 + 5]!;
            y[r9 + 3]! -= l3 * v00 + l4 * v10 + l5 * v20;
            y[r9 + 4]! -= l3 * v01 + l4 * v11 + l5 * v21;
            y[r9 + 5]! -= l3 * v02 + l4 * v12 + l5 * v22;
            const l6: number = lx[l9 + 6]!;
            const l7: number = lx[l9 + 7]!;
            const l8: number = lx[l9 + 8]!;
            y[r9 + 6]! -= l6 * v00 + l7 * v10 + l8 * v20;
            y[r9 + 7]! -= l6 * v01 + l7 * v11 + l8 * v21;
            y[r9 + 8]! -= l6 * v02 + l7 * v12 + l8 * v22;
          }
          const c6: number = 6 * c;
          const i00: number = invD[c6]!;
          const i10: number = invD[c6 + 1]!;
          const i11: number = invD[c6 + 2]!;
          const i20: number = invD[c6 + 3]!;
          const i21: number = invD[c6 + 4]!;
          const i22: number = invD[c6 + 5]!;
          // L_{k, c} = V_c^T * D_c^{-1}
          const f00: number = v00 * i00 + v10 * i10 + v20 * i20;
          const f01: number = v00 * i10 + v10 * i11 + v20 * i21;
          const f02: number = v00 * i20 + v10 * i21 + v20 * i22;
          const f10: number = v01 * i00 + v11 * i10 + v21 * i20;
          const f11: number = v01 * i10 + v11 * i11 + v21 * i21;
          const f12: number = v01 * i20 + v11 * i21 + v21 * i22;
          const f20: number = v02 * i00 + v12 * i10 + v22 * i20;
          const f21: number = v02 * i10 + v12 * i11 + v22 * i21;
          const f22: number = v02 * i20 + v12 * i21 + v22 * i22;
          li[end] = k;
          li9[end] = 9 * k;
          const e9: number = 9 * end;
          lx[e9] = f00;
          lx[e9 + 1] = f01;
          lx[e9 + 2] = f02;
          lx[e9 + 3] = f10;
          lx[e9 + 4] = f11;
          lx[e9 + 5] = f12;
          lx[e9 + 6] = f20;
          lx[e9 + 7] = f21;
          lx[e9 + 8] = f22;
          p00 -= f00 * v00 + f01 * v10 + f02 * v20;
          p10 -= f10 * v00 + f11 * v10 + f12 * v20;
          p11 -= f10 * v01 + f11 * v11 + f12 * v21;
          p20 -= f20 * v00 + f21 * v10 + f22 * v20;
          p21 -= f20 * v01 + f21 * v11 + f22 * v21;
          p22 -= f20 * v02 + f21 * v12 + f22 * v22;
          next[c] = end + 1;
          y[c9] = 0;
          y[c9 + 1] = 0;
          y[c9 + 2] = 0;
          y[c9 + 3] = 0;
          y[c9 + 4] = 0;
          y[c9 + 5] = 0;
          y[c9 + 6] = 0;
          y[c9 + 7] = 0;
          y[c9 + 8] = 0;
          marks[c] = 0;
        }
        // Exact 3x3 symmetric LDL^T pivot check and inverse.
        if (p00 > 0) {
          const invD0: number = 1 / p00;
          const l10: number = p10 * invD0;
          const l20: number = p20 * invD0;
          const d1: number = p11 - p10 * l10;
          if (d1 > 0) {
            const invD1: number = 1 / d1;
            const v21: number = p21 - p20 * l10;
            const l21: number = v21 * invD1;
            const d2: number = p22 - p20 * l20 - v21 * l21;
            if (d2 > 0) {
              const invD2: number = 1 / d2;
              const m10: number = -l10;
              const m20: number = l10 * l21 - l20;
              const m21: number = -l21;
              const i22: number = invD2;
              const i21: number = m21 * invD2;
              const i20: number = m20 * invD2;
              const i11: number = invD1 + m21 * i21;
              const i10: number = m10 * invD1 + m21 * i20;
              const i00: number = invD0 + m10 * m10 * invD1 + m20 * i20;
              const k6: number = 6 * k;
              invD[k6] = i00;
              invD[k6 + 1] = i10;
              invD[k6 + 2] = i11;
              invD[k6 + 3] = i20;
              invD[k6 + 4] = i21;
              invD[k6 + 5] = i22;
              continue;
            }
          }
        }
        return false;
      }
      return true;
    },
    solve: (x): void => {
      for (let c: number = 0; c < m; ++c) {
        const c3: number = 3 * c;
        const x0: number = x[c3]!;
        const x1: number = x[c3 + 1]!;
        const x2: number = x[c3 + 2]!;
        const end: number = lp[c + 1]!;
        for (let j: number = lp[c]!; j < end; ++j) {
          const r3: number = 3 * li[j]!;
          const l9: number = 9 * j;
          x[r3]! -= lx[l9]! * x0 + lx[l9 + 1]! * x1 + lx[l9 + 2]! * x2;
          x[r3 + 1]! -= lx[l9 + 3]! * x0 + lx[l9 + 4]! * x1 + lx[l9 + 5]! * x2;
          x[r3 + 2]! -= lx[l9 + 6]! * x0 + lx[l9 + 7]! * x1 + lx[l9 + 8]! * x2;
        }
      }
      for (let k: number = 0; k < m; ++k) {
        const k3: number = 3 * k;
        const k6: number = 6 * k;
        const x0: number = x[k3]!;
        const x1: number = x[k3 + 1]!;
        const x2: number = x[k3 + 2]!;
        const i00: number = invD[k6]!;
        const i10: number = invD[k6 + 1]!;
        const i11: number = invD[k6 + 2]!;
        const i20: number = invD[k6 + 3]!;
        const i21: number = invD[k6 + 4]!;
        const i22: number = invD[k6 + 5]!;
        x[k3] = i00 * x0 + i10 * x1 + i20 * x2;
        x[k3 + 1] = i10 * x0 + i11 * x1 + i21 * x2;
        x[k3 + 2] = i20 * x0 + i21 * x1 + i22 * x2;
      }
      for (let c: number = m - 1; c >= 0; --c) {
        const c3: number = 3 * c;
        let v0: number = x[c3]!;
        let v1: number = x[c3 + 1]!;
        let v2: number = x[c3 + 2]!;
        const end: number = lp[c + 1]!;
        for (let j: number = lp[c]!; j < end; ++j) {
          const r3: number = 3 * li[j]!;
          const l9: number = 9 * j;
          const xr0: number = x[r3]!;
          const xr1: number = x[r3 + 1]!;
          const xr2: number = x[r3 + 2]!;
          v0 -= lx[l9]! * xr0 + lx[l9 + 3]! * xr1 + lx[l9 + 6]! * xr2;
          v1 -= lx[l9 + 1]! * xr0 + lx[l9 + 4]! * xr1 + lx[l9 + 7]! * xr2;
          v2 -= lx[l9 + 2]! * xr0 + lx[l9 + 5]! * xr1 + lx[l9 + 8]! * xr2;
        }
        x[c3] = v0;
        x[c3 + 1] = v1;
        x[c3 + 2] = v2;
      }
    },
  };
}
