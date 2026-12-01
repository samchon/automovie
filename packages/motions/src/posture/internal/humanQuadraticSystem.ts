import type { IHumanQuadraticWorkspaceWork } from "./IHumanQuadraticWorkspaceWork";
import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";
import type { IHumanQuadraticBandScaled } from "./HumanQuadraticBand";

/*
 * Reset an owned upper band from current P, add its proximal diagonal and
 * provide storage for its in-place factor. Without work, the initial prepared
 * factor gets fresh storage that cannot alias a later solve's mutable
 * matrices.
 * Parameter s: Admitted scaled problem; only its in-range curvature band is read.
 * Parameter diagonal: Positive proximal regularization supplied by ADMM or
 * polishing.
 * Parameter work: Optional solve owner for adaptive and polishing factorization
 * storage.
 * Returns: Owned canonical upper band, reset before row assembly and in-place
 * factorization.
 */
export function humanQuadraticSystem(
  s: IHumanQuadraticBandScaled,
  diagonal: number,
  work?: IHumanQuadraticWorkspaceWork,
): IHumanQuadraticWorkspaceFactor {
  let matrices: IHumanQuadraticWorkspaceFactor | undefined = work?.matrices;
  if (
    matrices === undefined ||
    matrices.n !== s.n ||
    matrices.band !== s.band
  ) {
    const forwardStart: Float64Array = new Float64Array(s.n + 1);
    let entries: number = 0;
    for (let i: number = 0; i < s.n; ++i) {
      forwardStart[i] = entries;
      entries += Math.min(s.band, i);
    }
    forwardStart[s.n] = entries;
    matrices = {
      n: s.n,
      band: s.band,
      system: Array.from(
        { length: s.n },
        (_: unknown, i: number): Float64Array =>
          new Float64Array(Math.min(s.band + 1, s.n - i)),
      ),
      forward: new Float64Array(entries),
      forwardStart,
    };
    if (work !== undefined) work.matrices = matrices;
  }
  for (let i: number = 0; i < s.n; ++i) {
    const row: Float64Array = matrices.system[i]!;
    row.set(s.p[i]!);
    row[0] = row[0]! + diagonal;
  }
  return matrices;
}
