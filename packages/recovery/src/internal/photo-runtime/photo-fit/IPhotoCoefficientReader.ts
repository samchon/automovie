import type { PhotoModelLoader } from "../../../photo/runtime/structures/PhotoModelLoader";
import type { IPhotoModelFile } from "../photo-model/IPhotoModelFile";

/** Caller-owned coefficient reader with explicit release. */
export interface IPhotoCoefficientReader<T> {
  /**
   * Read, verify and reuse the current source's decoded model until its
   * source identity, filename, byte length or digest changes, or `close()` runs.
   */
  load(
    models?: string | PhotoModelLoader,
    file?: IPhotoModelFile,
  ): Promise<T>;

  /** Release any held reader, decoded model and pending state. */
  close(): void;
}
