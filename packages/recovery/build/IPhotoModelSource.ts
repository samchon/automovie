import type { IPhotoModelFile } from "../src/internal/photo-runtime/photo-model/IPhotoModelFile";

/** One pinned file and its download address. */
export interface IPhotoModelSource {
  /** Folder under the models root, with `/` separators; empty for the root. */
  folder: string;

  /** The file's name, length and digest. */
  file: IPhotoModelFile;

  /** The download address. */
  url: string;
}
