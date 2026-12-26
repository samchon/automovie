import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IFilmSampleSum } from "./IFilmSampleSum";

/**
 * Dispose and forget the sum's float targets, if it holds any.
 */
export function releaseFilmSampleSumTargets(
  sum: Pick<IFilmSampleSum, "sums">,
): void {
  const { sums } = sum;
  if (sums === null) return;
  sum.sums = null;
  restoreRenderModeState([() => sums[0].dispose(), () => sums[1].dispose()]);
}
