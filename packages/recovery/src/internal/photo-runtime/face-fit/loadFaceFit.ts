import { photoCoefficientReader } from "../photo-fit/photoCoefficientReader";
import { shareCoefficients } from "../photo-fit/shareCoefficients";
import { FACE_FIT_PIN } from "./FACE_FIT_PIN";
import { decodeFaceFit, type IFaceModel } from "./faceModel";

/** Read and validate the face projection model on first use. */
export const loadFaceFit = photoCoefficientReader<IFaceModel>(
  FACE_FIT_PIN,
  (read: () => Promise<ArrayBuffer>) => shareCoefficients(async (): Promise<IFaceModel> => {
    const model: IFaceModel = await decodeFaceFit(await read(), "preview");
    // One shared promise serves all consumers of this source. Publish a
    // read-only snapshot so an edit cannot change later predictions.
    for (const row of model.weights) Object.freeze(row);
    for (
      const vector of
      [model.mean, model.scale, model.intercept, model.weights, model.maximum, model.enabled]
    )
      Object.freeze(vector);
    return Object.freeze(model);
  }),
);
