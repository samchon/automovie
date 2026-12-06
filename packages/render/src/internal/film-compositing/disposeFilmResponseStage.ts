import { disposeFilmMediumPass } from "../volumetric-lighting/disposeFilmMediumPass";
import { disposeFilmSampleSum } from "./disposeFilmSampleSum";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import { releaseFilmResponseTargets } from "./releaseFilmResponseTargets";

/** Release the response stage's targets, sample sum, medium, programs and quad. */
export function disposeFilmResponseStage(stage: IFilmResponseStage): void {
  releaseFilmResponseTargets(stage);
  disposeFilmSampleSum(stage.sum);
  disposeFilmMediumPass(stage.medium);
  stage.downsample.dispose();
  stage.blur.dispose();
  stage.final.dispose();
  stage.quad.geometry.dispose();
}
