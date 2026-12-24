import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { assertRecoveryCameraMapControls } from "./assertRecoveryCameraMapControls";
import { assertRecoveryCameraSeedControls } from "./assertRecoveryCameraSeedControls";
import { prepareRecoveryCameraViewSet } from "./prepareRecoveryCameraViewSet";

/**
 * Admit at least two fixed RGB8 views, up to the caller's view cap, and return
 * supplied corrected pinhole charts in source order.
 */
export function admitRecoveryCameraScene(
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
  const budget: typeof input.budget = input.budget;
  const { maxViews, maxSeedPairs } = budget;
  if (
    (maxViews !== undefined &&
    maxViews < 2) ||
    (maxSeedPairs !== undefined &&
    maxSeedPairs < 1)
  )
    return refuseRecoveryAdmission(
      "$input.budget", budget, "At least two views and one seed pair where a limit is given.",
      "invalid-camera-scene: invalid view or seed pair limit",
      "Allow at least two views and one seed pair, or leave the limits out.",
    );
  if (
    [budget.maxCameraAttempts, budget.maxTotalResectionTrials, budget.maxTriangulations, budget.maxJointFits].some(
      (limit: number | undefined): boolean => limit !== undefined && limit < 1,
    )
  )
    return refuseRecoveryAdmission(
      "$input.budget", budget, "At least one of each work where a total is given.",
      "invalid-camera-scene: invalid total of the run", "Allow at least one, or leave the total out.",
    );
  if (maxViews !== undefined && input.views.length > maxViews)
    return refuseRecoveryAdmission(
      "$input.views", input.views.length, "At most " + maxViews + " views.",
      "invalid-camera-scene: views exceed the view budget", "Reduce the view count or increase maxViews.",
    );
  const seed: ReturnType<typeof assertRecoveryCameraSeedControls> =
    assertRecoveryCameraSeedControls(input.seedPolicy, input.seedBudget, true);
  if (!seed.success) return seed;
  const map: ReturnType<typeof assertRecoveryCameraMapControls> =
    assertRecoveryCameraMapControls(input.policy, budget);
  if (!map.success) return map;
  const prepared: ReturnType<typeof prepareRecoveryCameraViewSet> = prepareRecoveryCameraViewSet(
    input,
    input.budget.maxPixels,
    input.seedBudget.maxPixels,
    seedViews,
  );
  if (!prepared.success) return prepared;
  return { success: true, value: prepared.value.charts };
}
