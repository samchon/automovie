import type {
  IAutoMovieRecoveryCameraPairAdmission,
  IAutoMovieRecoveryCameraPairInput,
} from "@automovie/interface";

import type { IRecoveryCameraViewSet } from "./IRecoveryCameraViewSet";
import { assertRecoveryCameraSeedControls } from "./assertRecoveryCameraSeedControls";
import { prepareRecoveryCameraViewSet } from "./prepareRecoveryCameraViewSet";

/**
 * Admit exactly two fixed RGB8 views with unique identities under one
 * asserted scene.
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
