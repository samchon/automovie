import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";

/**
 * Solve U-transpose U x=b by the original two banded triangular sweeps. Upper
 * row i stores U(i,i+j) for j in [0,min(band,n-1-i)]; forward row i stores its
 * finalized U(t,i) in increasing t order. The same finite nonsingular factor
 * serves ADMM and every active-set refinement step.
 * Parameter factor: Canonical upper factor plus exact forward-row copies from the
 * same completed Cholesky recurrence; its n matches the right-hand side.
 * Returns: The reader of the fresh solution from the right-hand side.
 */
export function prepareHumanQuadraticSubstitute(
  factor: IHumanQuadraticWorkspaceFactor,
): (b: Float64Array, into?: Float64Array) => Float64Array {
  const n: number = factor.n;
  const u: Float64Array[] = factor.system;
  if (factor.band === 0)
    return (b: Float64Array, into?: Float64Array): Float64Array => {
      const x: Float64Array = into ?? new Float64Array(n);
      for (let i: number = 0; i < n; ++i) {
        const diagonal: number = u[i]![0]!;
        x[i] = b[i]! / diagonal / diagonal;
      }
      return x;
    };
  const forward: Float64Array = factor.forward;
  const rawStarts: Readonly<Float64Array> = factor.forwardStart;
  const starts: Int32Array = new Int32Array(n + 1);
  for (let i: number = 0; i <= n; ++i) starts[i] = rawStarts[i]!;
  return (b: Float64Array, into?: Float64Array): Float64Array => {
    const x: Float64Array = into ?? new Float64Array(n);
    for (let i: number = 0; i < n; ++i) {
      let v: number = b[i]!;
      const start: number = starts[i]!;
      const length: number = starts[i + 1]! - start;
      const first: number = i - length;
      for (let j: number = 0; j < length; ++j)
        v -= forward[start + j]! * x[first + j]!;
      x[i] = v / u[i]![0]!;
    }
    for (let i: number = n - 1; i >= 0; --i) {
      const row: Float64Array = u[i]!;
      let v: number = x[i]!;
      const rowLen: number = row.length;
      for (let offset: number = 1; offset < rowLen; ++offset)
        v -= row[offset]! * x[i + offset]!;
      x[i] = v / row[0]!;
    }
    return x;
  };
}
