import type { PhotoModelLoader } from "../../../photo/runtime/structures/PhotoModelLoader";
import type { IPhotoModelFile } from "../photo-model/IPhotoModelFile";
import type { IPhotoCoefficientReader } from "./IPhotoCoefficientReader";
import type { IPhotoFitReader } from "./IPhotoFitReader";
import { createPhotoFitReader } from "./createPhotoFitReader";

/**
 * Read, verify and prepare a silhouette model for one call without retaining
 * module-level state.
 */
export async function loadPhotoFit(
  models?: string | PhotoModelLoader,
  file?: IPhotoModelFile,
): Promise<IPhotoFitReader> {
  const reader: IPhotoCoefficientReader<IPhotoFitReader> =
    createPhotoFitReader();
  try {
    return await reader.load(models, file);
  } finally {
    reader.close();
  }
}
