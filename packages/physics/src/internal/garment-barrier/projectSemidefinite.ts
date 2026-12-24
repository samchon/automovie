/**
 * Replace a symmetric matrix, packed by rows, with its nearest positive
 * semidefinite one, as Codim-IPC 9c6cbe3a (Apache-2.0), `Math/UTILS.h`,
 * `makePD` clamps its negative eigenvalues.
 *
 * The eigenpairs follow EISPACK `tred2` and `tql2` (Wilkinson & Reinsch,
 * Handbook for Automatic Computation Vol. II, Linear Algebra, 1971):
 * Householder tridiagonalization followed by implicit QL iteration with
 * Wilkinson shifts, using the caller's `vectors` (`>= n * n`) and `values`
 * (`>= 3 * n`) buffers with zero allocations. Return false when an
 * eigenvalue does not converge within 50 QL shifts.
 *
 * When `skipEigenOnPd` is true, tests positive definiteness via an exact
 * unpivoted Sylvester `L D L^T` pass first and returns immediately without
 * modifying `matrix` whenever every pivot is strictly positive.
 */
export function projectSemidefinite(
  n: number,
  matrix: Float64Array,
  vectors: Float64Array,
  values: Float64Array,
  skipEigenOnPd: boolean = false,
): boolean {
  const a: Float64Array = matrix;
  const nn: number = n * n;
  if (n === 0) return true;
  if (n === 1) {
    const v0: number = a[0]!;
    values[0] = v0;
    vectors[0] = 1;
    a[0] = v0 > 0 ? v0 : 0;
    return true;
  }

  if (skipEigenOnPd) {
    let pd: boolean = true;
    for (let i: number = 0; i < n; ++i) {
      const iRow: number = i * n;
      for (let j: number = 0; j < i; ++j) {
        const jRow: number = j * n;
        let sum: number = a[iRow + j]!;
        for (let k: number = 0; k < j; ++k)
          sum -= vectors[iRow + k]! * vectors[jRow + k]! * values[k]!;
        vectors[iRow + j] = sum * values[n + j]!;
      }
      let diag: number = a[iRow + i]!;
      for (let k: number = 0; k < i; ++k) {
        const lik: number = vectors[iRow + k]!;
        diag -= lik * lik * values[k]!;
      }
      if (diag > 0) {
        values[i] = diag;
        values[n + i] = 1 / diag;
      } else {
        pd = false;
        break;
      }
    }
    if (pd) return true;
  }

  for (let i: number = 0; i < nn; ++i) vectors[i] = a[i]!;

  // 1. Householder tridiagonalization (tred2).
  // values[0..n-1] holds d, values[n..2n-1] holds e.
  const lastRow: number = (n - 1) * n;
  for (let j: number = 0; j < n; ++j) values[j] = vectors[lastRow + j]!;

  for (let i: number = n - 1; i > 0; --i) {
    let scale: number = 0;
    let h: number = 0;
    for (let k: number = 0; k < i; ++k) scale += Math.abs(values[k]!);
    if (scale === 0) {
      values[n + i] = values[i - 1]!;
      const prevRow: number = (i - 1) * n;
      const iRow: number = i * n;
      for (let j: number = 0; j < i; ++j) {
        values[j] = vectors[prevRow + j]!;
        vectors[iRow + j] = 0;
        vectors[j * n + i] = 0;
      }
    } else {
      const invScale: number = 1 / scale;
      for (let k: number = 0; k < i; ++k) {
        const dk: number = values[k]! * invScale;
        values[k] = dk;
        h += dk * dk;
      }
      let f: number = values[i - 1]!;
      let g: number = Math.sqrt(h);
      if (f > 0) g = -g;
      values[n + i] = scale * g;
      h -= f * g;
      values[i - 1] = f - g;
      for (let j: number = 0; j < i; ++j) values[n + j] = 0;

      for (let j: number = 0; j < i; ++j) {
        f = values[j]!;
        vectors[j * n + i] = f;
        g = values[n + j]! + vectors[j * n + j]! * f;
        for (let k: number = j + 1; k < i; ++k) {
          const vkj: number = vectors[k * n + j]!;
          g += vkj * values[k]!;
          values[n + k]! += vkj * f;
        }
        values[n + j] = g;
      }
      f = 0;
      const invH: number = 1 / h;
      for (let j: number = 0; j < i; ++j) {
        const ej: number = values[n + j]! * invH;
        values[n + j] = ej;
        f += ej * values[j]!;
      }
      const hh: number = f / (h + h);
      for (let j: number = 0; j < i; ++j) values[n + j]! -= hh * values[j]!;
      const prevRow: number = (i - 1) * n;
      const iRow: number = i * n;
      for (let j: number = 0; j < i; ++j) {
        f = values[j]!;
        g = values[n + j]!;
        for (let k: number = j; k < i; ++k)
          vectors[k * n + j]! -= f * values[n + k]! + g * values[k]!;
        values[j] = vectors[prevRow + j]!;
        vectors[iRow + j] = 0;
      }
    }
    values[i] = h;
  }

  // Accumulate orthogonal Householder transformations in `vectors`.
  for (let i: number = 0; i < n - 1; ++i) {
    vectors[lastRow + i] = vectors[i * n + i]!;
    vectors[i * n + i] = 1;
    const h: number = values[i + 1]!;
    if (h !== 0) {
      const invH: number = 1 / h;
      for (let k: number = 0; k <= i; ++k)
        values[k] = vectors[k * n +
        i +
        1]! * invH;
      for (let j: number = 0; j <= i; ++j) {
        let g: number = 0;
        for (let k: number = 0; k <= i; ++k)
          g += vectors[k * n + i + 1]! * vectors[k * n + j]!;
        for (let k: number = 0; k <= i; ++k)
          vectors[k * n +
          j]! -= g * values[k]!;
      }
    }
    for (let k: number = 0; k <= i; ++k) vectors[k * n + i + 1] = 0;
  }
  for (let j: number = 0; j < n; ++j) {
    values[j] = vectors[lastRow + j]!;
    vectors[lastRow + j] = 0;
  }
  vectors[lastRow + n - 1] = 1;
  values[n] = 0;

  // 2. Implicit QL algorithm with Wilkinson shifts (tql2).
  for (let i: number = 1; i < n; ++i) values[n + i - 1] = values[n + i]!;
  values[2 * n - 1] = 0;

  let f: number = 0;
  let tst1: number = 0;
  const eps: number = Number.EPSILON;
  for (let l: number = 0; l < n; ++l) {
    const scaleL: number = Math.abs(values[l]!) + Math.abs(values[n + l]!);
    if (scaleL > tst1) tst1 = scaleL;
    let m: number = l;
    while (m < n) {
      if (Math.abs(values[n + m]!) <= eps * tst1) break;
      ++m;
    }
    if (m > l) {
      let iter: number = 0;
      do {
        if (++iter > 50) return false;
        let g: number = values[l]!;
        let p: number = (values[l + 1]! - g) / (2 * values[n + l]!);
        let r: number = hypot2(p, 1);
        if (p < 0) r = -r;
        values[l] = values[n + l]! / (p + r);
        values[l + 1] = values[n + l]! * (p + r);
        const dl1: number = values[l + 1]!;
        let h: number = g - values[l]!;
        for (let i: number = l + 2; i < n; ++i) values[i]! -= h;
        f += h;

        p = values[m]!;
        let c: number = 1;
        let c2: number = 1;
        let c3: number = 1;
        const el1: number = values[n + l + 1]!;
        let s: number = 0;
        let s2: number = 0;
        for (let i: number = m - 1; i >= l; --i) {
          c3 = c2;
          c2 = c;
          s2 = s;
          const ei: number = values[n + i]!;
          g = c * ei;
          h = c * p;
          r = hypot2(p, ei);
          values[n + i + 1] = s * r;
          s = ei / r;
          c = p / r;
          const di: number = values[i]!;
          p = c * di - s * g;
          values[i + 1] = h + s * (c * g + s * di);
          for (let k: number = 0; k < n; ++k) {
            const kRow: number = k * n;
            const vh: number = vectors[kRow + i + 1]!;
            const vi: number = vectors[kRow + i]!;
            vectors[kRow + i + 1] = s * vi + c * vh;
            vectors[kRow + i] = c * vi - s * vh;
          }
        }
        p = -s * s2 * c3 * el1 * values[n + l]! / dl1;
        values[n + l] = s * p;
        values[l] = c * p;
      } while (Math.abs(values[n + l]!) > eps * tst1);
    }
    values[l]! += f;
    values[n + l] = 0;
  }

  // 3. Reconstruct nearest PSD matrix Q * max(Lambda, 0) * Q^T.
  let posCount: number = 0;
  for (let k: number = 0; k < n; ++k) {
    if (values[k]! > 0) {
      values[n + posCount] = k;
      ++posCount;
    }
  }
  if (posCount === n) return true;
  if (posCount === 0) {
    a.fill(0, 0, nn);
    return true;
  }
  for (let i: number = 0; i < n; ++i) {
    const iRow: number = n * i;
    for (let p: number = 0; p < posCount; ++p) {
      const k: number = values[n + p]!;
      values[2 * n + p] = values[k]! * vectors[iRow + k]!;
    }
    for (let j: number = i; j < n; ++j) {
      const jRow: number = n * j;
      let sum: number = 0;
      for (let p: number = 0; p < posCount; ++p)
        sum += values[2 * n + p]! * vectors[jRow + values[n + p]!]!;
      a[iRow + j] = sum;
      a[jRow + i] = sum;
    }
  }
  return true;
}

function hypot2(a: number, b: number): number {
  const aa: number = Math.abs(a);
  const bb: number = Math.abs(b);
  if (aa < 1e150 && bb < 1e150 && (aa > 1e-150 || bb > 1e-150)) {
    return Math.sqrt(aa * aa + bb * bb);
  }
  if (aa === 0) return bb;
  if (bb === 0) return aa;
  if (aa >= bb) {
    const r: number = bb / aa;
    return aa * Math.sqrt(1 + r * r);
  }
  const r: number = aa / bb;
  return bb * Math.sqrt(1 + r * r);
}
