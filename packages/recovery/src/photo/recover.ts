import type { IAutoMovieRecoveryError, IAutoMovieResult } from "@automovie/interface";

import { recoverPhotoImages } from "../internal/human-photo/recoverPhotoImages";
import type { IPhotoRecovery } from "./IPhotoRecovery";
import type { IPhotoRequest } from "./IPhotoRequest";

/**
 * Read images in order and await confirmation before detecting the next.
 * Request checks precede detection. A detector failure stops the sequence.
 * Marks follow AutoMovieRecoveryHumanPhoto.measure admission order.
 * A missing face leaves the baseline unchanged. No photo or mask is retained.
 * Use AutoMovieRecoveryHumanPhoto.resolve for Human domain checks and defaults.
 * Aborting the signal rejects the operation.
 */
export function recover(
  request: IPhotoRequest,
): Promise<IAutoMovieResult<IPhotoRecovery, IAutoMovieRecoveryError.IAdmission, null>> {
  return recoverPhotoImages(request);
}
