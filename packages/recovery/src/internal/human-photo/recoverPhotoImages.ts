import type {
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPhotoObservation } from "../../photo/IPhotoObservation";
import type { IPhotoRecovery } from "../../photo/IPhotoRecovery";
import type { IPhotoRequest } from "../../photo/IPhotoRequest";
import { fitPhotoObservations } from "./fitPhotoObservations";
import { observePhotoImages } from "./observePhotoImages";

/** Read the photos and fit what they show. A finding of the first step is not told again by the second. */
export async function recoverPhotoImages(
  request: IPhotoRequest,
): Promise<IAutoMovieResult<IPhotoRecovery, IAutoMovieRecoveryError.IAdmission>> {
  const observed: IAutoMovieResult<IPhotoObservation[], IAutoMovieRecoveryError.IAdmission> =
    await observePhotoImages(request);
  request.signal?.throwIfAborted();
  const fitted: IAutoMovieResult<IPhotoRecovery, IAutoMovieRecoveryError.IAdmission> =
    fitPhotoObservations({ ...request, views: observed.value });
  if (observed.success) return fitted;
  const told: Set<string> = new Set(observed.errors.flatMap((
    { path }: IAutoMovieRecoveryError.IAdmission,
  ): string[] => [
    path,
    // The same photo is a view of the fit, without marks and face.
    path.replace("$input.images", "$input.views").replace("].image", "].face"),
  ]));
  return {
    success: false,
    value: fitted.value,
    errors: [
      ...observed.errors,
      ...(fitted.success ? [] : fitted.errors.filter((
        { path }: IAutoMovieRecoveryError.IAdmission,
      ): boolean => !told.has(path))),
    ],
  };
}
