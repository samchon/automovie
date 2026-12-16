import type { PhotoDetectorBackend } from "../../../photo/runtime/structures/PhotoDetectorBackend";

/** The worker loaded every graph on its backend. */
export interface IPhotoDetectorLoadedResponse {
  /** Loaded discriminant. */
  type: "loaded";

  /**
   * The answered request's ordinal.
   *
   * @type uint32
   */
  id: number;

  /** The backend TF.js reports as running. */
  backend: PhotoDetectorBackend;
}
