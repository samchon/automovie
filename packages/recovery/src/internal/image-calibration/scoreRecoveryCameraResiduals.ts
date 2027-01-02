import type { IAutoMovieRecoveryCameraResidualsScore } from "../contracts";

import { placeRecoveryRanks } from "./placeRecoveryRanks";

/**
 * Keep finite residuals whose magnitude is at most the supplied pixel threshold.
 */
export function scoreRecoveryCameraResiduals(
  residuals: readonly (number | null)[],
  thresholdPx: number,
): IAutoMovieRecoveryCameraResidualsScore.IResult {
  const indices: number[] = [],
    values: number[] = [];
  for (let at: number = 0; at < residuals.length; at++) {
    const residual: number | null = residuals[at]!;
    if (residual === null) continue;
    const magnitude: number = Math.abs(residual);
    // An unbounded cutoff still requires a representable residual.
    if (magnitude < Infinity && magnitude <= thresholdPx) {
      indices.push(at);
      values.push(magnitude);
    }
  }
  if (values.length === 0) return { indices, medianPx: null, p90Px: null };
  // Most hypotheses lose by support alone. Only ties and published results
  // need order statistics. The magnitudes above are an owned snapshot.
  let median: number | undefined;
  let p90: number | undefined;
  function quantile(at: number): number {
    const lower: number = Math.floor(at);
    return values[lower]! +
      (values[Math.ceil(at)]! -
      values[lower]!) * (at -
      lower);
  }
  function rank(): void {
    if (median !== undefined) return;
    const middle: number = 0.5 * (values.length - 1);
    const tail: number = 0.9 * (values.length - 1);
    if (values.length > 1) {
      const ranks: number[] = [Math.floor(middle), Math.ceil(middle)];
      if (Math.floor(tail) > Math.ceil(middle)) ranks.push(Math.floor(tail));
      ranks.push(Math.ceil(tail));
      placeRecoveryRanks(values, ranks);
    }
    median = quantile(middle);
    p90 = quantile(tail);
    values.length = 0;
  }
  return {
    indices,
    get medianPx(): number {
      rank();
      return median!;
    },
    get p90Px(): number {
      rank();
      return p90!;
    },
  };
}
