import type { IFilmSampleSum } from "./IFilmSampleSum";

/**
 * Dispose and forget the sum's float targets, if it holds any.
 */
export function releaseFilmSampleSumTargets(
  sum: Pick<IFilmSampleSum, "sums">,
): void {
  if (sum.sums === null) return;
  for (const target of sum.sums) target.dispose();
  sum.sums = null;
}
