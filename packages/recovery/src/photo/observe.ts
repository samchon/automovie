import type {
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { observePhotoImages } from "../internal/human-photo/observePhotoImages";
import type { IPhotoObservation } from "./IPhotoObservation";
import type { IPhotoRequest } from "./IPhotoRequest";

/** Read and confirm once. The caller owns the snapshots and can edit them before each fit. */
export function observe(
  request: Omit<IPhotoRequest, "baseline" | "appearance">,
): Promise<IAutoMovieResult<IPhotoObservation[], IAutoMovieRecoveryError.IAdmission, null>> {
  return observePhotoImages(request);
}
