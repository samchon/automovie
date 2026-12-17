import type {
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieRecoveryHumanPhoto as Photo } from "../../photo/AutoMovieRecoveryHumanPhoto";
import type { AutoMovieRecoveryPhotoCalibration as Calibration } from "../../photo/AutoMovieRecoveryPhotoCalibration";
import { recoveryFinding } from "../operation-results/recoveryFinding";

export function preparePhotoObservation(
  prepared: Calibration.IPrepared,
  input: Calibration.IObservation,
): IAutoMovieResult<Photo.IProjectionView, IAutoMovieRecoveryError, null> {
  if (!input.visible.size && !input.mask)
    return {
      success: false, value: null,
      errors: [recoveryFinding("$input", "refused", "Supply a confirmed site or labelled silhouette.")],
    };
  const visible = new Map<string, Photo.IVisibleSite>();
  for (const [id, { pixel, confidence }] of input.visible) {
    if (
      !id.trim() ||
      !(confidence === null ||
      (confidence >= 0 &&
      confidence <= 1))
    )
      return {
        success: false, value: null,
        errors: [recoveryFinding("$input.visible", "refused", "Check the site name and optional detector score.")],
      };
    const corrected: ReturnType<Calibration.IPrepared["correct"]> = prepared.correct(
      input.capture,
      pixel,
    );
    if (!corrected.success) return corrected;
    visible.set(id, { pixel: corrected.value, confidence });
  }
  const view: Photo.IProjectionView = {
    width: prepared.width,
    height: prepared.height,
    camera: structuredClone(prepared.camera),
    pose: structuredClone(input.pose),
    visible,
  };
  if (input.mask) {
    const mask: ReturnType<Calibration.IPrepared["mask"]> = prepared.mask(
      input.capture,
      input.mask,
    );
    if (!mask.success) return mask;
    view.mask = mask.value;
  }
  return { success: true, value: view };
}
