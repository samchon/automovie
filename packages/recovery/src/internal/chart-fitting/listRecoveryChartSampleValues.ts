import type { IAutoMovieRecoveryChartFit } from "../contracts";

/** Every value that the rows and the normal block of some observations are laid from. */
export function listRecoveryChartSampleValues(
  observations: IAutoMovieRecoveryChartFit.IInput["observations"],
  own: readonly number[],
): Float64Array {
  const values: number[] = [];
  for (const index of own) {
    const { u, v, weight, pointMm, physicalJet } = observations[index]!;
    values.push(u, v, weight, pointMm[0], pointMm[1], pointMm[2], physicalJet ? physicalJet.directions.length : -1);
    for (const { du, dv, targetMm } of physicalJet?.directions ?? [])
      values.push(du, dv, targetMm[0], targetMm[1], targetMm[2]);
  }
  return Float64Array.from(values);
}
