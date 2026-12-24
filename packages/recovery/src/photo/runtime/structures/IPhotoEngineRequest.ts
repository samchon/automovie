import type { IPhotoEngineFile } from "./IPhotoEngineFile";
import type { PhotoDetectorBackend } from "./PhotoDetectorBackend";

/** What an engine needs to build a detector. */
export interface IPhotoEngineRequest {
  /** The verified files of each graph, by its role. */
  files: Readonly<Record<string, IPhotoEngineFile[]>>;

  /** The options the model set states. */
  options: Readonly<Record<string, unknown>>;

  /** The backend to run. */
  backend: PhotoDetectorBackend;
}
