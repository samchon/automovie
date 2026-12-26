import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IFilmSampleSum } from "./IFilmSampleSum";
import { releaseFilmSampleSumTargets } from "./releaseFilmSampleSumTargets";

/**
 * Release the sum's float targets, its program and its quad's geometry.
 */
export function disposeFilmSampleSum(sum: IFilmSampleSum): void {
  restoreRenderModeState([
    () => releaseFilmSampleSumTargets(sum),
    () => sum.material.dispose(),
    () => sum.quad.geometry.dispose(),
  ]);
}
