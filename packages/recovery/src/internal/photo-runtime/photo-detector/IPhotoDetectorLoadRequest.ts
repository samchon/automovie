import type { PhotoDetectorBackend } from "../../../photo/runtime/structures/PhotoDetectorBackend";

/** Backend and location of the pinned graphs. */
export interface IPhotoDetectorLoadRequest {
  /** The models root on the page's origin. */
  models: string;

  /** The backend to run. */
  backend: PhotoDetectorBackend;
}
