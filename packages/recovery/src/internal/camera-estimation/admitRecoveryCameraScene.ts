import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryError,
} from "../contracts";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { tellRecoverySettings } from "../operation-settings/tellRecoverySettings";
import { prepareRecoveryCameraViewSet } from "./prepareRecoveryCameraViewSet";
import { settleRecoveryCameraScene } from "./settleRecoveryCameraScene";

/**
 * Admit at least two fixed RGB8 views, up to the caller's view cap, and return
 * supplied corrected pinhole charts in source order. A setting without a
 * meaning is named beside the charts.
 */
export function admitRecoveryCameraScene(
  given: IAutoMovieRecoveryCameraSceneInput,
): IAutoMovieResult<IAutoMovieRecoveryCameraChartCreation.IResult[], IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryCameraChartCreation.IResult[] | null> {
  const found: IAutoMovieRecoveryError.IAdmission[] = [];
  const input: IAutoMovieRecoveryCameraSceneInput = settleRecoveryCameraScene(
    given,
    found,
  );
  return tellRecoverySettings(admit(input), found);
}

function admit(
  input: IAutoMovieRecoveryCameraSceneInput,
): IAutoMovieResult<IAutoMovieRecoveryCameraChartCreation.IResult[], IAutoMovieRecoveryError.IAdmission, null> {
  if (input.views.length < 2)
    return refuseRecoveryAdmission(
      "$input.views", input.views.length, "At least two views.",
      "invalid-camera-scene: a set of at least two views is required", "Supply at least two calibrated views of the same scene.",
    );
  const seedViews: typeof input.seedViews = input.seedViews;
  if (
    seedViews !== undefined &&
    (seedViews[0] === seedViews[1] ||
      seedViews.some((view: number): boolean => input.views[view] === undefined))
  )
    return refuseRecoveryAdmission(
      "$input.seedViews", seedViews, "Indices of two different views.",
      "invalid-camera-scene: the seed names two different views", "Name two supplied views or leave the choice to the evidence.",
    );
  const { maxViews } = input.budget;
  if (maxViews !== undefined && input.views.length > maxViews)
    return refuseRecoveryAdmission(
      "$input.views", input.views.length, "At most " + maxViews + " views.",
      "invalid-camera-scene: views exceed the view budget", "Reduce the view count or increase maxViews.",
    );
  const prepared: ReturnType<typeof prepareRecoveryCameraViewSet> = prepareRecoveryCameraViewSet(
    input,
    input.budget.maxPixels,
    input.seedBudget.maxPixels,
    seedViews,
  );
  if (!prepared.success) return prepared;
  return { success: true, value: prepared.value.charts };
}
