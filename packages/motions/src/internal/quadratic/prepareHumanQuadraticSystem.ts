import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";

/**
 * Prepare the regularized upper band and the storage for in-place factorization.
 * Parameter s: Admitted scaled problem; only its in-range curvature band is read.
 * Parameter diagonal: Positive proximal regularization supplied by the solver.
 * Returns: The allocator of fresh storage or the reset of storage from this
 * allocator, restoring the upper band before assembly.
 */
export function prepareHumanQuadraticSystem(
  s: Pick<IHumanQuadraticBandScaled, "n" | "band" | "p">,
  diagonal: number,
): (
  workspace?: IHumanQuadraticWorkspaceFactor,
) => IHumanQuadraticWorkspaceFactor {
  const { n, band, p } = s;
  const starts: Float64Array = new Float64Array(n + 1);
  // The sum of min(band, k) over the rows k before this one.
  const tri: number = (band * (band + 1)) / 2;
  for (let i: number = 0; i <= n; ++i)
    starts[i] =
      i <= band ? (i * (i - 1)) / 2 : tri + band * (i - band - 1);
  let mayHaveNegativeZero: boolean = false;
  const base: Float64Array[] = new Array<Float64Array>(n);
  for (let i: number = 0; i < n; ++i) {
    const len: number = band + 1 < n - i ? band + 1 : n - i;
    const row: Float64Array = new Float64Array(len);
    const src: Float64Array = p[i]!;
    row.set(src);
    row[0] = row[0]! + diagonal;
    // Assembly only adds to these entries or replaces them with +0.
    if (!mayHaveNegativeZero)
      for (let j: number = 1; j < len; ++j)
        if (Object.is(row[j], -0)) {
          mayHaveNegativeZero = true;
          break;
        }
    base[i] = row;
  }
  return (workspace): IHumanQuadraticWorkspaceFactor => {
    if (workspace !== undefined) {
      for (let i: number = 0; i < n; ++i) workspace.system[i]!.set(base[i]!);
      return workspace;
    }
    const system: Float64Array[] = new Array<Float64Array>(n);
    for (let i: number = 0; i < n; ++i) system[i] = base[i]!.slice();
    return {
      n,
      band,
      system,
      forward: new Float64Array(starts[n]!),
      forwardStart: starts,
      mayHaveNegativeZero,
      initial: new Float64Array(n),
      offsets: new Int32Array(band),
      terms: new Float64Array(band),
    };
  };
}
