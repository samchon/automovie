import { Singleton } from "tstl";

import { decodePhotoFit } from "./decodePhotoFit";
import { preparePhotoPredictor } from "./tensor/predictPhotoModel";

/** Share a single in-flight load and its decoded model across all callers. */
export function preparePhotoFit(read: () => Promise<ArrayBuffer>) {
  let coefficients = new Singleton(load);
  return () => coefficients.get();

  async function load() {
    try {
      const { model, front, paired } = await decodePhotoFit(await read(), "preview");
      return { predict: preparePhotoPredictor(model), front, paired };
    } catch (error) {
      // Reset once per failed initialization, before any caller can retry.
      coefficients = new Singleton(load);
      throw error;
    }
  }
}
