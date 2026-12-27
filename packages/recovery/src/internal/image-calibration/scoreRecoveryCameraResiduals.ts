import type { IAutoMovieRecoveryCameraResidualsScore } from "@automovie/interface";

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
    if (residual !== null && Math.abs(residual) <= thresholdPx) {
      indices.push(at);
      values.push(Math.abs(residual));
    }
  }
  if (values.length === 0) return { indices, medianPx: null, p90Px: null };
  // Most hypotheses lose by support alone. Only ties and published results
  // need order statistics. The magnitudes above are an owned snapshot.
  let median: number | undefined;
  let p90: number | undefined;
  function quantile(share: number): number {
    const at: number = share * (values.length - 1);
    const lower: number = Math.floor(at);
    return values[lower]! +
      (values[Math.ceil(at)]! -
      values[lower]!) * (at -
      lower);
  }
  function rank(): void {
    if (median !== undefined) return;
    values.sort((a: number, b: number): number => a - b);
    median = quantile(0.5);
    p90 = quantile(0.9);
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
