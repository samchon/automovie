import type { IAutoMovieRenderFilmResponseRenderer } from "../../scene/lighting/IAutoMovieRenderFilmResponseRenderer";
import { appendRenderFailures } from "../render-modes/appendRenderFailures";
import { throwRenderFailures } from "../render-modes/throwRenderFailures";
import type { IFilmResponseStagePrior } from "./IFilmResponseStagePrior";
import type { IFilmSampleSumPrior } from "./IFilmSampleSumPrior";

/**
 * Return a draw or shutter sample to the host. An unavailable destination
 * need not prevent the next picture from using the host's curve and exposure.
 * Keep the submission failure first and allocate no callbacks per sample.
 */
export function restoreFilmResponse(
  renderer: IAutoMovieRenderFilmResponseRenderer,
  prior: IFilmSampleSumPrior | IFilmResponseStagePrior,
  failures?: unknown[],
): void {
  try {
    renderer.setRenderTarget(prior.target);
  } catch (error) {
    appendRenderFailures(failures ??= [], error);
  }
  try {
    renderer.toneMapping = prior.toneMapping;
  } catch (error) {
    appendRenderFailures(failures ??= [], error);
  }
  try {
    renderer.toneMappingExposure = prior.exposure;
  } catch (error) {
    appendRenderFailures(failures ??= [], error);
  }
  try {
    renderer.autoClear = prior.autoClear;
  } catch (error) {
    appendRenderFailures(failures ??= [], error);
  }
  if ("shadowUpdate" in prior)
    try {
      renderer.shadowMap.autoUpdate = prior.shadowUpdate;
    } catch (error) {
      appendRenderFailures(failures ??= [], error);
    }
  if (failures !== undefined) throwRenderFailures(failures);
}
