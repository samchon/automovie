import { shareCoefficients } from "./shareCoefficients";
import { decodePhotoFit } from "./decodePhotoFit";
import { preparePhotoPredictor } from "./tensor/predictPhotoModel";

/** Share a single in-flight load and its decoded model across all callers. */
export function preparePhotoFit(read: () => Promise<ArrayBuffer>) {
  return shareCoefficients(async () => {
    const { model, front, paired } = await decodePhotoFit(await read(), "preview");
    return { predict: preparePhotoPredictor(model), front, paired };
  });
}
