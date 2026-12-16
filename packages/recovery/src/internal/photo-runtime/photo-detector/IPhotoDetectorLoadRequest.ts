import type { PhotoDetectorBackend } from "../../../photo/runtime/structures/PhotoDetectorBackend";

/** Ask the worker to start a backend and load the pinned graphs. */
export interface IPhotoDetectorLoadRequest {
  /** Load discriminant. */
  type: "load";

  /**
   * The request's ordinal within its worker.
   *
   * @type uint32
   */
  id: number;

  /** The models root on the page's origin. */
  models: string;

  /** The backend to run. */
  backend: PhotoDetectorBackend;
}
