import type { IPhotoDetectorDetectRequest } from "./IPhotoDetectorDetectRequest";
import type { IPhotoDetectorLoadRequest } from "./IPhotoDetectorLoadRequest";

/** A message from the page to the photo detector worker. */
export type IPhotoDetectorRequest =
  | IPhotoDetectorLoadRequest
  | IPhotoDetectorDetectRequest;
