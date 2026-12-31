import type { IPhotoCoefficientReader } from "../photo-fit/IPhotoCoefficientReader";
import { photoCoefficientReader } from "../photo-fit/photoCoefficientReader";
import { shareCoefficients } from "../photo-fit/shareCoefficients";
import { FACE_FIT_PIN } from "./FACE_FIT_PIN";
import type { IFaceModel } from "./IFaceModel";
import { decodeFaceFit } from "./decodeFaceFit";

/** Create a caller-owned face projection coefficient reader with explicit release. */
export function createFaceFitReader(): IPhotoCoefficientReader<IFaceModel> {
  return photoCoefficientReader<IFaceModel>(
    FACE_FIT_PIN,
    (read: () => Promise<ArrayBuffer>) =>
      shareCoefficients(async (): Promise<IFaceModel> => {
        const model: IFaceModel = await decodeFaceFit(await read(), "preview");
        // Publish a read-only snapshot so an edit cannot change later predictions.
        for (const row of model.weights) Object.freeze(row);
        for (const vector of Object.values(model)) Object.freeze(vector);
        return Object.freeze(model);
      }),
  );
}
