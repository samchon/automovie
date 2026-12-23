import type { IPhotoDetectorSpec } from "../../../photo/runtime/structures/IPhotoDetectorSpec";
import type { IPhotoEngineSession } from "../../../photo/runtime/structures/IPhotoEngineSession";
import type { PhotoDetectorBackend } from "../../../photo/runtime/structures/PhotoDetectorBackend";

/** The detectors loaded for one subject. */
export interface IPhotoDetectors {
  /** The backend running them. */
  backend: PhotoDetectorBackend;

  /** Each detector of the model set with its open engine, in the set's order. */
  open: { spec: IPhotoDetectorSpec; session: IPhotoEngineSession }[];
}
