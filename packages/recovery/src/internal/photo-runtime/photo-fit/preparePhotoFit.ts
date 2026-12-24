import type { IPhotoFit } from "./IPhotoFit";
import type { IPhotoFitReader } from "./IPhotoFitReader";
import { decodePhotoFit } from "./decodePhotoFit";
import { shareCoefficients } from "./shareCoefficients";
import { preparePhotoPredictor } from "./tensor/preparePhotoPredictor";

/** Share a single in-flight load and its decoded model across all callers. */
export function preparePhotoFit(
  read: () => Promise<ArrayBuffer>,
  description?: Pick<IPhotoFit, "controls" | "views" | "penalty">,
): () => Promise<IPhotoFitReader> {
  return shareCoefficients(async (): Promise<IPhotoFitReader> => {
    const fit: IPhotoFit = await decodePhotoFit(await read(), "preview", description);
    return { fit, predict: preparePhotoPredictor(fit) };
  });
}
