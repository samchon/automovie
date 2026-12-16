import type { IPhotoModelFile } from "./IPhotoModelFile";

/** A TensorFlow.js graph model pinned file by file. */
export interface IPhotoModelGraph {
  /** Folder under the models root, without leading or trailing slash. */
  folder: string;

  /** The `model.json` holding topology, signature and weight manifest. */
  topology: IPhotoModelFile;

  /** Weight shards in the manifest's order. */
  shards: IPhotoModelFile[];
}
