import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieRecoveryPhotoCalibration as Calibration } from "../../photo/AutoMovieRecoveryPhotoCalibration";
import { createRecoveryCameraChart } from "../camera-calibration/createRecoveryCameraChart";
import { recoveryFinding } from "../operation-results/recoveryFinding";

/** Camera registration and evaluation use one corrected pixel-centre chart. */
export function preparePhotoChart(
  view: Calibration.IChart,
): IAutoMovieResult<IAutoMovieRecoveryCameraChartCreation.IResult, IAutoMovieRecoveryError, null> {
  const { width, height, camera } = view;
  if (
    ![width, height, width * height].every((n: number): boolean => Number.isSafeInteger(n) && n > 0)
  )
    return {
      success: false, value: null,
      errors: [recoveryFinding("$input.view", "refused", "Use a positive, representable image extent.")],
    };
  if (
    camera.uncertaintyPx !== null &&
    !(Number.isFinite(camera.uncertaintyPx) &&
    camera.uncertaintyPx >= 0)
  )
    return {
      success: false, value: null,
      errors: [recoveryFinding(
        "$input.view.camera.uncertaintyPx", "refused", "Supply a finite nonnegative uncertainty or null.",
      )],
    };
  return createRecoveryCameraChart(view, "$input.view.camera");
}
