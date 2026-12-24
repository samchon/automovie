import type { IPhotoModelFile } from "./IPhotoModelFile";

/** One graph of a detector, pinned file by file. */
export interface IPhotoModelGraph {
  /** Folder under the models root, without leading or trailing slash. */
  folder: string;

  /**
   * Every file of the graph, in any order. An engine finds a file by its name
   * and what other files say of it, never by its place in this list.
   */
  files: IPhotoModelFile[];

  /**
   * Where the installer downloads each file, with `{name}` in place of the
   * file's name. Omit it for files the host places itself.
   */
  source?: string;
}
