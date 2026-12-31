import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryError,
} from "../contracts";

import type { AutoMovieRecoveryPhotoCalibration } from "../../photo/AutoMovieRecoveryPhotoCalibration";
import { createRecoveryCameraChart } from "../camera-calibration/createRecoveryCameraChart";
import { recoveryFinding } from "../operation-results/recoveryFinding";

/**
 * Camera registration and evaluation use one corrected pixel-centre chart. A
 * negative uncertainty is named, and the chart does not depend on it.
 */
export function preparePhotoChart(
  view: AutoMovieRecoveryPhotoCalibration.IChart,
): IAutoMovieResult<
  IAutoMovieRecoveryCameraChartCreation.IResult,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryCameraChartCreation.IResult | null
> {
  const { width, height, camera } = view;
  if (
    ![width, height, width * height].every((n: number): boolean => Number.isSafeInteger(n) && n > 0)
  )
    return {
      success: false, value: null,
      errors: [recoveryFinding("$input.view", "refused", "Use a positive, representable image extent.")],
    };
  const chart: ReturnType<typeof createRecoveryCameraChart> = createRecoveryCameraChart(
    view,
    "$input.view.camera",
  );
  if (
    camera.uncertaintyPx === null ||
    (camera.uncertaintyPx >= 0 && camera.uncertaintyPx < Infinity)
  )
    return chart;
  return {
    success: false,
    value: chart.value,
    errors: [
      recoveryFinding(
        "$input.view.camera.uncertaintyPx",
        "refused",
        "Supply a finite nonnegative uncertainty or null.",
      ),
      ...(chart.success ? [] : chart.errors),
    ],
  };
}
