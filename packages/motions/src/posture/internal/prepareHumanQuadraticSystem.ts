import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";

/*
 * Copy an owned upper band from P, add its proximal diagonal and provide
 * storage for its in-place factor, fresh at each read.
 * Parameter s: Admitted scaled problem; only its in-range curvature band is read.
 * Parameter diagonal: Positive proximal regularization supplied by the solver.
 * Returns: Fresh owned storage initialized from the prepared upper band before
 * row assembly and in-place factorization.
 */
export function prepareHumanQuadraticSystem(
  s: Pick<IHumanQuadraticBandScaled, "n" | "band" | "p">,
  diagonal: number,
): () => IHumanQuadraticWorkspaceFactor {
  const { n, band, p } = s;
  const starts: Float64Array = Float64Array.from(
    { length: n + 1 },
    // The sum of min(band, k) over the rows k before this one.
    (_: unknown, i: number): number =>
      i <= band
        ? (i * (i - 1)) / 2
        : (band * (band + 1)) / 2 + band * (i - band - 1),
  );
  const base: Float64Array[] = Array.from(
    { length: n },
    (_: unknown, i: number): Float64Array => {
      const row: Float64Array = new Float64Array(Math.min(band + 1, n - i));
      row.set(p[i]!);
      row[0] = row[0]! + diagonal;
      return row;
    },
  );
  return (): IHumanQuadraticWorkspaceFactor => ({
    n,
    band,
    system: base.map((row: Float64Array): Float64Array => row.slice()),
    forward: new Float64Array(starts[n]!),
    forwardStart: starts,
  });
}
