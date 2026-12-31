import type { IPhotoFit } from "./IPhotoFit";
import type { IPhotoFitReader } from "./IPhotoFitReader";
import { decodePhotoFit } from "./decodePhotoFit";
import { shareCoefficients } from "./shareCoefficients";
import { preparePhotoPredictor } from "./tensor/preparePhotoPredictor";

/**
 * Share a single in-flight load and its decoded model across all callers,
 * deferring predictor preparation until a caller actually predicts.
 */
export function preparePhotoFit(
  read: () => Promise<ArrayBuffer>,
  description?: Pick<IPhotoFit, "controls" | "views" | "penalty">,
): () => Promise<IPhotoFitReader> {
  return shareCoefficients(async (): Promise<IPhotoFitReader> => {
    const fit: IPhotoFit = await decodePhotoFit(await read(), "preview", description);
    let predictor: IPhotoFitReader["predict"] | undefined;
    return {
      fit,
      predict: (inputs, selected): Promise<(number[] | null)[]> => {
        predictor ??= preparePhotoPredictor(fit);
        return predictor(inputs, selected);
      },
    };
  });
}
