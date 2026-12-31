import type { PhotoModelLoader } from "../../../photo/runtime/structures/PhotoModelLoader";
import type { IPhotoCoefficientReader } from "../photo-fit/IPhotoCoefficientReader";
import type { IPhotoModelFile } from "../photo-model/IPhotoModelFile";
import type { IFaceModel } from "./IFaceModel";
import { createFaceFitReader } from "./createFaceFitReader";

/**
 * Read and validate a face projection model for one call without retaining
 * module-level state.
 *
 * Callers reusing a model across requests should hold an
 * `AutoMovieRecoveryPhotoCoefficients` instance and release it with `close()`.
 *
 * @param models Where the coefficient files are served, or a function that reads one.
 * @param file Another document than the packaged one, by name, length and digest.
 */
export async function loadFaceFit(
  models?: string | PhotoModelLoader,
  file?: IPhotoModelFile,
): Promise<IFaceModel> {
  const reader: IPhotoCoefficientReader<IFaceModel> = createFaceFitReader();
  try {
    return await reader.load(models, file);
  } finally {
    reader.close();
  }
}
