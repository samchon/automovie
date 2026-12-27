import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

import type { IPhotoRecovery } from "../../photo/IPhotoRecovery";
import type { IPhotoRequest } from "../../photo/IPhotoRequest";
import { fitPhotoObservations } from "./fitPhotoObservations";
import { observePhotoImages } from "./observePhotoImages";

/**
 * Read the photos and fit what they show. Both steps check what the request says of the
 * portrait and the stature, so what the first one told there is not told again.
 */
export async function recoverPhotoImages(
  request: IPhotoRequest,
): Promise<IAutoMovieResult<IPhotoRecovery, IAutoMovieRecoveryError.IAdmission>> {
  const { observed, unread }: Awaited<ReturnType<typeof observePhotoImages>> =
    await observePhotoImages(request);
  request.signal?.throwIfAborted();
  const fitted: IAutoMovieResult<IPhotoRecovery, IAutoMovieRecoveryError.IAdmission> =
    fitPhotoObservations({ ...request, views: observed.value }, unread);
  if (observed.success) return fitted;
  const told: ReadonlySet<string> = new Set(
    observed.errors.map(({ path }) => path),
  );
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
