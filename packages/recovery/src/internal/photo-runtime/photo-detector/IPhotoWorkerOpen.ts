import type { IPhotoDetectorLoadRequest } from "./IPhotoDetectorLoadRequest";

export interface IPhotoWorkerOpen extends IPhotoDetectorLoadRequest {
  type: "open";
}
