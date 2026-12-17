import type {
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPhotoObservation } from "../../photo/IPhotoObservation";
import type { IPhotoRecovery } from "../../photo/IPhotoRecovery";
import type { IPhotoRequest } from "../../photo/IPhotoRequest";
import { fitPhotoObservations } from "./fitPhotoObservations";
import { observePhotoImages } from "./observePhotoImages";

export async function recoverPhotoImages(
  request: IPhotoRequest,
): Promise<IAutoMovieResult<IPhotoRecovery, IAutoMovieRecoveryError.IAdmission, null>> {
  const observed: IAutoMovieResult<IPhotoObservation[], IAutoMovieRecoveryError.IAdmission, null> =
    await observePhotoImages(request);
  if (!observed.success) return observed;
  request.signal?.throwIfAborted();
  return fitPhotoObservations({ ...request, views: observed.value });
}
