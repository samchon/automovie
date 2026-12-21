/** The smallest normal binary64 magnitude. */
const TINY: number = 2.2250738585072014e-308;

/**
 * Replace a symmetric matrix, packed by rows, with its nearest positive
 * semidefinite one, as Codim-IPC 9c6cbe3a (Apache-2.0), `Math/UTILS.h`,
 * `makePD` clamps its negative eigenvalues.
 *
 * The eigenvectors follow Jolt Physics 7f019b7 (MIT, Jorrit Rouwe),
 * `Jolt/Math/EigenValueSymmetric.h`, `EigenValueSymmetric`: cyclic Jacobi
 * rotations, with the normal limit of binary64 instead of binary32. Like
 * the source, return false when fifty sweeps do not converge. The matrix
 * is then unusable.
 */
export function projectSemidefinite(
  n: number,
  matrix: Float64Array,
  vectors: Float64Array,
  values: Float64Array,
): boolean {
  const a: Float64Array = matrix;
  let converged: boolean = false;
  vectors.fill(0, 0, n * n);
  // Rotate the upper triangle only. The lower one keeps the input.
  for (let i: number = 0; i < n; ++i) {
    vectors[n * i + i] = 1;
    values[i] = a[n * i + i]!;
    values[n + i] = values[i]!;
    values[2 * n + i] = 0;
  }
  for (let sweep: number = 0; sweep < 50; ++sweep) {
    let sum: number = 0;
    for (let p: number = 0; p < n - 1; ++p)
      for (let q: number = p + 1; q < n; ++q) sum += Math.abs(a[n * p + q]!);
    const mean: number = sum / (n * n);
    if (mean < TINY) {
      converged = true;
      break;
    }
    const threshold: number = sweep < 4 ? 0.2 * mean : TINY;
    for (let p: number = 0; p < n - 1; ++p)
      for (let q: number = p + 1; q < n; ++q) {
        const off: number = a[n * p + q]!;
        const size: number = Math.abs(off);
        const small: number = 100 * size;
        const first: number = Math.abs(values[p]!);
        const second: number = Math.abs(values[q]!);
        if (sweep > 4 && first + small === first && second + small === second) {
          a[n * p + q] = 0;
          continue;
        }
        if (size <= threshold) continue;
        const gap: number = values[q]! - values[p]!;
        let t: number;
        if (Math.abs(gap) + small === Math.abs(gap)) t = off / gap;
        else {
          const theta: number = 0.5 * gap / off;
          t = 1 / (Math.abs(theta) + Math.sqrt(1 + theta * theta));
          if (theta < 0) t = -t;
        }
        const c: number = 1 / Math.sqrt(1 + t * t);
        const s: number = t * c;
        const tau: number = s / (1 + c);
        const shift: number = t * off;
        const pRow: number = n * p;
        const qRow: number = n * q;
        a[pRow + q] = 0;
        values[2 * n + p]! -= shift;
        values[2 * n + q]! += shift;
        values[p]! -= shift;
        values[q]! += shift;
        for (let j: number = 0; j < p; ++j) {
          const jRow: number = n * j;
          const g: number = a[jRow + p]!;
          const h: number = a[jRow + q]!;
          a[jRow + p] = g - s * (h + g * tau);
          a[jRow + q] = h + s * (g - h * tau);
        }
        for (let j: number = p + 1; j < q; ++j) {
          const g: number = a[pRow + j]!;
          const h: number = a[n * j + q]!;
          a[pRow + j] = g - s * (h + g * tau);
          a[n * j + q] = h + s * (g - h * tau);
        }
        for (let j: number = q + 1; j < n; ++j) {
          const g: number = a[pRow + j]!;
          const h: number = a[qRow + j]!;
          a[pRow + j] = g - s * (h + g * tau);
          a[qRow + j] = h + s * (g - h * tau);
        }
        for (let j: number = 0; j < n; ++j) {
          const jRow: number = n * j;
          const g: number = vectors[jRow + p]!;
          const h: number = vectors[jRow + q]!;
          vectors[jRow + p] = g - s * (h + g * tau);
          vectors[jRow + q] = h + s * (g - h * tau);
        }
      }
    for (let p: number = 0; p < n; ++p) {
      values[n + p]! += values[2 * n + p]!;
      values[p] = values[n + p]!;
      values[2 * n + p] = 0;
    }
  }
  if (!converged) return false;
  for (let i: number = 0; i < n; ++i)
    for (let j: number = i; j < n; ++j) {
      let sum: number = 0;
      for (let k: number = 0; k < n; ++k)
        if (values[k]! > 0)
          sum += values[k]! * vectors[n * i + k]! * vectors[n * j + k]!;
      a[n * i + j] = sum;
      a[n * j + i] = sum;
    }
  return true;
}
