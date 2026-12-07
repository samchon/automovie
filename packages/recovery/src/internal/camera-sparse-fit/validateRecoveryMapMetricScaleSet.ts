import type { IAutoMovieRecoveryMapMetricScales } from "@automovie/interface";

import {
  validateRecoveryMapMetricScales,
} from "../camera-calibration/validateRecoveryMapMetricScales";

/** Validate the original positive column scales for a physical map metric. */
export function validateRecoveryMapMetricScaleSet(
  scales: IAutoMovieRecoveryMapMetricScales,
): void {
  validateRecoveryMapMetricScales(scales.cameraScales, scales.pointScales);
}
