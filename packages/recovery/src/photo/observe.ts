import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../internal/contracts";

import { observePhotoImages } from "../internal/human-photo/observePhotoImages";
import type { IPhotoObservation } from "./IPhotoObservation";
import type { IPhotoRequest } from "./IPhotoRequest";

/**
 * Read and confirm once. The caller owns the snapshots and can edit them before
 * each fit. An unreadable photo keeps its place without marks and is named.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export async function observe(
  request: Omit<IPhotoRequest, "baseline" | "appearance">,
): Promise<IAutoMovieResult<IPhotoObservation[], IAutoMovieRecoveryError.IAdmission>> {
  return (await observePhotoImages(request)).observed;
}
