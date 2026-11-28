import type {
  IAutoMovieRecoveryCameraPairAdmission,
  IAutoMovieRecoveryCameraPairInput,
} from "@automovie/interface";

import { assertRecoveryCameraSeedControls } from "./assertRecoveryCameraSeedControls";
import {
  type IRecoveryCameraViewSet,
  prepareRecoveryCameraViewSet,
} from "./prepareRecoveryCameraViewSet";

/*
 * Admit exactly one calibrated pair and return its ordered charts and total
 * pixel population before feature extraction.
 */
export function admitRecoveryCameraPair(
  input: IAutoMovieRecoveryCameraPairInput,
): IAutoMovieRecoveryCameraPairAdmission.IResult {
  if (input.views.length !== 2)
    throw new Error("invalid-camera-input: a two-view pair is required");
  assertRecoveryCameraSeedControls(input.policy, input.budget);
  const { charts, pixels }: IRecoveryCameraViewSet =
    prepareRecoveryCameraViewSet(
      input,
      input.budget.maxPixels,
      input.budget.maxPixels,
    );
  return { charts: [charts[0]!, charts[1]!], pixels };
}
