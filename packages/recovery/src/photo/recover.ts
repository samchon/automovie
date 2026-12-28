import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../internal/contracts";

import { recoverPhotoImages } from "../internal/human-photo/recoverPhotoImages";
import type { IPhotoRecovery } from "./IPhotoRecovery";
import type { IPhotoRequest } from "./IPhotoRequest";

/**
 * Read images in order and await confirmation before detecting the next.
 * Request checks precede detection. A photo the detectors cannot read is named,
 * keeps its place without marks, and the next one follows. Marks follow AutoMovieRecoveryHumanPhoto.measure admission order.
 * A missing single face leaves the baseline unchanged. Additional portraits
 * follow the same compatibility and precedence rules as fit. Fields omitted
 * by every portrait keep their baseline values.
 * No photo or mask is retained.
 * Use AutoMovieRecoveryHumanPhoto.resolve for Human domain checks and defaults.
 * Aborting the signal rejects the operation.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export function recover(
  request: IPhotoRequest,
): Promise<IAutoMovieResult<IPhotoRecovery, IAutoMovieRecoveryError.IAdmission>> {
  return recoverPhotoImages(request);
}
