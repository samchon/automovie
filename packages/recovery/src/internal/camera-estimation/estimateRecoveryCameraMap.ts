import type {
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

import { estimateRecoveryCameraScene } from "./estimateRecoveryCameraScene";
import { openRecoveryCameraMap } from "./openRecoveryCameraMap";

/** Estimate a camera map as a scene without limits on the whole run. */
export function estimateRecoveryCameraMap(
  input: IAutoMovieRecoveryCameraMapInput,
  options: Pick<IAutoMovieRecoveryOptions, "cancelled" | "onProgress" | "extractor"> = {},
): IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraSceneEstimate> {
  return estimateRecoveryCameraScene(openRecoveryCameraMap(input), options);
}
