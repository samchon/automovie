import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

import type { AutoMovieRecoveryHumanPhoto } from "../../photo/AutoMovieRecoveryHumanPhoto";
import type { AutoMovieRecoveryPhotoCalibration } from "../../photo/AutoMovieRecoveryPhotoCalibration";
import { recoveryFinding } from "../operation-results/recoveryFinding";

/** Correct every site and the silhouette. What cannot be corrected is left out and named. */
export function preparePhotoObservation(
  prepared: AutoMovieRecoveryPhotoCalibration.IPrepared,
  input: AutoMovieRecoveryPhotoCalibration.IObservation,
): IAutoMovieResult<AutoMovieRecoveryHumanPhoto.IProjectionView, IAutoMovieRecoveryError, AutoMovieRecoveryHumanPhoto.IProjectionView | null> {
  if (!input.visible.size && !input.mask)
    return {
      success: false, value: null,
      errors: [recoveryFinding("$input", "refused", "Supply a confirmed site or labelled silhouette.")],
    };
  const errors: IAutoMovieRecoveryError[] = [];
  const visible = new Map<string, AutoMovieRecoveryHumanPhoto.IVisibleSite>();
  for (const [id, { pixel, confidence }] of input.visible) {
    const path: string = `$input.visible[${JSON.stringify(id)}]`;
    const accepted: boolean = id.trim().length > 0 &&
      (confidence === null || (confidence >= 0 && confidence <= 1));
    if (!accepted) {
      errors.push(
        recoveryFinding(
          path,
          "refused",
          "Check the site name and optional detector score.",
        ),
      );
      continue;
    }
    const corrected: ReturnType<AutoMovieRecoveryPhotoCalibration.IPrepared["correct"]> = prepared.correct(
      input.capture,
      pixel,
    );
    if (corrected.success)
      visible.set(id, { pixel: corrected.value, confidence });
    else errors.push(...corrected.errors.map((
      error: IAutoMovieRecoveryError,
    ): IAutoMovieRecoveryError => ({ ...error, path })));
  }
  const view: AutoMovieRecoveryHumanPhoto.IProjectionView = {
    width: prepared.width,
    height: prepared.height,
    camera: structuredClone(prepared.camera),
    pose: structuredClone(input.pose),
    visible,
  };
  if (input.mask) {
    const mask: ReturnType<AutoMovieRecoveryPhotoCalibration.IPrepared["mask"]> = prepared.mask(
      input.capture,
      input.mask,
    );
    if (mask.value !== null) view.mask = mask.value;
    if (!mask.success) errors.push(...mask.errors);
  }
  return errors.length === 0
    ? { success: true, value: view }
    : { success: false, value: visible.size || view.mask ? view : null, errors };
}
