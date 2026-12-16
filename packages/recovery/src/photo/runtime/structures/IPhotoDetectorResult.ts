import type { IPhotoDetectorFailure } from "./IPhotoDetectorFailure";
import type { IPhotoDetectorSuccess } from "./IPhotoDetectorSuccess";

/** A photo detector outcome, narrowed by `success`. */
export type IPhotoDetectorResult<T> =
  | IPhotoDetectorSuccess<T>
  | IPhotoDetectorFailure;
