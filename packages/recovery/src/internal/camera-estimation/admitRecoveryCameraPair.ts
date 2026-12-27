import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraPairAdmission,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryError,
} from "../contracts";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { tellRecoverySettings } from "../operation-settings/tellRecoverySettings";
import type { IRecoveryCameraViewSet } from "./IRecoveryCameraViewSet";
import { prepareRecoveryCameraViewSet } from "./prepareRecoveryCameraViewSet";
import { settleRecoveryCameraSeedControls } from "./settleRecoveryCameraSeedControls";

/**
 * Admit exactly two fixed RGB8 views with unique identities under one
 * asserted scene. A setting without a meaning is named beside the charts.
 */
export function admitRecoveryCameraPair(
  input: IAutoMovieRecoveryCameraPairInput,
): IAutoMovieResult<IAutoMovieRecoveryCameraPairAdmission.IResult, IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryCameraPairAdmission.IResult | null> {
  if (input.views.length !== 2)
    return refuseRecoveryAdmission(
      "$input.views", input.views.length, "Exactly two views.",
      "invalid-camera-input: a two-view pair is required", "Supply two calibrated views of the same scene.",
    );
  const found: IAutoMovieRecoveryError.IAdmission[] = [];
  const { budget } = settleRecoveryCameraSeedControls(
    input.policy,
    input.budget,
    found,
  );
  const prepared: ReturnType<typeof prepareRecoveryCameraViewSet> = prepareRecoveryCameraViewSet(
    input,
    budget.maxPixels,
    budget.maxPixels,
  );
  if (!prepared.success) return tellRecoverySettings(prepared, found);
  const { charts, pixels }: IRecoveryCameraViewSet = prepared.value;
  const value: IAutoMovieRecoveryCameraPairAdmission.IResult = {
    charts: [charts[0]!, charts[1]!],
    pixels,
  };
  return tellRecoverySettings({ success: true, value }, found);
}
