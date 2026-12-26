import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { disposeFilmMediumPass } from "../volumetric-lighting/disposeFilmMediumPass";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import { disposeFilmSampleSum } from "./disposeFilmSampleSum";
import { releaseFilmLookTextures } from "./releaseFilmLookTextures";
import { releaseFilmResponseTargets } from "./releaseFilmResponseTargets";

/** Release the response stage's targets, look, sample sum, medium, programs and quad. */
export function disposeFilmResponseStage(stage: IFilmResponseStage): void {
  restoreRenderModeState([
    () => releaseFilmResponseTargets(stage),
    () => releaseFilmLookTextures(stage),
    () => disposeFilmSampleSum(stage.sum),
    () => disposeFilmMediumPass(stage.medium),
    () => stage.blank.dispose(),
    () => stage.downsample.dispose(),
    () => stage.blur.dispose(),
    () => stage.gather.dispose(),
    () => stage.final.dispose(),
    () => stage.quad.geometry.dispose(),
  ]);
}
