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
  const starts: Float64Array = Float64Array.from(
    { length: n + 1 },
    // The sum of min(band, k) over the rows k before this one.
    (_: unknown, i: number): number =>
      i <= band
        ? (i * (i - 1)) / 2
        : (band * (band + 1)) / 2 + band * (i - band - 1),
  );
  let mayHaveNegativeZero: boolean = false;
  const base: Float64Array[] = Array.from(
    { length: n },
    (_: unknown, i: number): Float64Array => {
      const row: Float64Array = new Float64Array(Math.min(band + 1, n - i));
      row.set(p[i]!);
      row[0] = row[0]! + diagonal;
      // Assembly only adds to these entries or replaces them with +0.
      if (!mayHaveNegativeZero)
        for (let j: number = 1; j < row.length; ++j)
          if (Object.is(row[j], -0)) {
            mayHaveNegativeZero = true;
            break;
          }
      return row;
    },
  );
  return (workspace): IHumanQuadraticWorkspaceFactor => {
    if (workspace !== undefined) {
      for (let i: number = 0; i < n; ++i) workspace.system[i]!.set(base[i]!);
      return workspace;
    }
    return {
      n,
      band,
      system: base.map((row: Float64Array): Float64Array => row.slice()),
      forward: new Float64Array(starts[n]!),
      forwardStart: starts,
      mayHaveNegativeZero,
      initial: new Float64Array(n),
      offsets: new Int32Array(band),
      terms: new Float64Array(band),
    };
  };
}
