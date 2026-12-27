import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../internal/contracts";

import { fitPhotoObservations } from "../internal/human-photo/fitPhotoObservations";
import type { IPhotoFitRequest } from "./IPhotoFitRequest";
import type { IPhotoRecovery } from "./IPhotoRecovery";

/**
 * Refit edited observations without reading images. Additional neutral views
 * require measured scales, frontal poses, lip contact and compatible estimates.
 * The selected portrait wins each field, followed by the first available
 * additional estimate. Pose, lip gap and scale describe the selected portrait.
 * A mark or portrait that cannot be used is left out and named.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export function fitObservations(
  request: IPhotoFitRequest,
): IAutoMovieResult<IPhotoRecovery, IAutoMovieRecoveryError.IAdmission> {
  return fitPhotoObservations(request);
}
