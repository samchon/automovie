import type { IPhotoDetectorDetectRequest } from "./IPhotoDetectorDetectRequest";

export interface IPhotoWorkerDetect extends IPhotoDetectorDetectRequest {
  type: "detect";
}
