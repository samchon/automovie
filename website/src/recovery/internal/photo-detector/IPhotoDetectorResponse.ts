import type { IPhotoDetectorDetectedResponse } from "./IPhotoDetectorDetectedResponse";
import type { IPhotoDetectorFailedResponse } from "./IPhotoDetectorFailedResponse";
import type { IPhotoDetectorLoadedResponse } from "./IPhotoDetectorLoadedResponse";

/** A message from the photo detector worker to the page. */
export type IPhotoDetectorResponse =
  | IPhotoDetectorLoadedResponse
  | IPhotoDetectorDetectedResponse
  | IPhotoDetectorFailedResponse;
