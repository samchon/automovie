import type { IPhotoModelSet } from "../../../photo/runtime/structures/IPhotoModelSet";
import type { PhotoDetectorBackend } from "../../../photo/runtime/structures/PhotoDetectorBackend";

/** Which detectors to load, from where and on what. */
export interface IPhotoDetectorLoadRequest {
  /** The models root on the page's origin. */
  models: string;

  /** The backend to run. */
  backend: PhotoDetectorBackend;

  /** The detectors with their engines and files. */
  set: IPhotoModelSet;
}
