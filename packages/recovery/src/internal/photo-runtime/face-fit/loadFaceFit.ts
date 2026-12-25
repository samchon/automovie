import type { PhotoModelLoader } from "../../../photo/runtime/structures/PhotoModelLoader";
import { photoCoefficientReader } from "../photo-fit/photoCoefficientReader";
import { shareCoefficients } from "../photo-fit/shareCoefficients";
import type { IPhotoModelFile } from "../photo-model/IPhotoModelFile";
import { FACE_FIT_PIN } from "./FACE_FIT_PIN";
import type { IFaceModel } from "./IFaceModel";
import { decodeFaceFit } from "./decodeFaceFit";

/**
 * Read and validate a face projection model on first use.
 *
 * @param models Where the coefficient files are served, or a function that reads one.
 * @param file Another document than the packaged one, by name, length and digest.
 */
export const loadFaceFit: (
  models?: string | PhotoModelLoader,
  file?: IPhotoModelFile,
) => Promise<IFaceModel> = photoCoefficientReader<IFaceModel>(
  FACE_FIT_PIN,
  (read: () => Promise<ArrayBuffer>) => shareCoefficients(async (): Promise<IFaceModel> => {
    const model: IFaceModel = await decodeFaceFit(await read(), "preview");
    // One shared promise serves all consumers of this source. Publish a
    // read-only snapshot so an edit cannot change later predictions.
    for (const row of model.weights) Object.freeze(row);
    for (const vector of Object.values(model)) Object.freeze(vector);
    return Object.freeze(model);
  }),
);
