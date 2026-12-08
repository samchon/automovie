import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapInput,
} from "@automovie/interface";

import { assertRecoveryCameraMapControls } from "./assertRecoveryCameraMapControls";
import { assertRecoveryCameraSeedControls } from "./assertRecoveryCameraSeedControls";
import { prepareRecoveryCameraViewSet } from "./prepareRecoveryCameraViewSet";

/**
 * Admit exactly three fixed RGB8 views with unique identities and supplied
 * corrected pinhole calibration.
 */
export function admitRecoveryCameraMap(
  input: IAutoMovieRecoveryCameraMapInput,
): IAutoMovieRecoveryCameraChartCreation.IResult[] {
  if (input.views.length !== 3)
    throw new Error("invalid-camera-map: a three-view map is required");
  assertRecoveryCameraSeedControls(input.seedPolicy, input.seedBudget);
  assertRecoveryCameraMapControls(input.policy, input.budget);
  return prepareRecoveryCameraViewSet(
    input,
    input.budget.maxPixels,
    input.seedBudget.maxPixels,
  ).charts;
}
