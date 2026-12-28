import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryTrackPair,
} from "../contracts";

import { createRecoveryCameraScene } from "./createRecoveryCameraScene";
import { openRecoveryCameraMap } from "./openRecoveryCameraMap";

/** Build a camera map as a scene without limits on the whole run. */
export function createRecoveryCameraMap(
  input: IAutoMovieRecoveryCameraMapInput,
  features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
  charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
  pairs: readonly IAutoMovieRecoveryTrackPair[],
  descriptorComparisons: number,
  checkpoint: AutoMovieRecoveryBudgetCallback.Progress,
): IAutoMovieResult<IAutoMovieRecoveryCameraSceneEstimate, IAutoMovieRecoveryError, IAutoMovieRecoveryCameraSceneEstimate | null> {
  return createRecoveryCameraScene(
    openRecoveryCameraMap(input),
    features,
    charts,
    pairs,
    descriptorComparisons,
    checkpoint,
  );
}
