import type { IPhotoSegmenterSpec } from "../../../photo/runtime/structures/IPhotoSegmenterSpec";
import type { PhotoDetectorBackend } from "../../../photo/runtime/structures/PhotoDetectorBackend";

/** A single image and its segmentation model. */
export interface IPhotoSegmentRequest {
  image: ImageData;

  /** The models root on the page's origin. */
  models: string;
  spec: IPhotoSegmenterSpec;
  backend: PhotoDetectorBackend;
}
