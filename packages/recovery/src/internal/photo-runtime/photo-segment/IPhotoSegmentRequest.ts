import type { IPhotoSegmenterSpec } from "../../../photo/runtime/structures/IPhotoSegmenterSpec";
import type { PhotoDetectorBackend } from "../../../photo/runtime/structures/PhotoDetectorBackend";

/** The one message a segmenting worker receives. */
export interface IPhotoSegmentRequest {
  image: ImageData;

  /** The models root on the page's origin. */
  models: string;
  spec: IPhotoSegmenterSpec;
  backend: PhotoDetectorBackend;
}
