import type { IPhotoControlEstimate } from "./IPhotoControlEstimate";
export type { IPhotoControlEstimate } from "./IPhotoControlEstimate";

import { BODY_FIT_PIN } from "../../internal/photo-runtime/photo-fit/BODY_FIT_PIN";
import { PHOTO_FIT_LEVELS } from "../../internal/photo-runtime/photo-fit/PHOTO_FIT_LEVELS";
import { photoCoefficientReader } from "../../internal/photo-runtime/photo-fit/photoCoefficientReader";
import { preparePhotoFit } from "../../internal/photo-runtime/photo-fit/preparePhotoFit";
import type { PhotoModelLoader } from "./structures/PhotoModelLoader";

const coefficients = photoCoefficientReader("body-v1.json.gz", preparePhotoFit, BODY_FIT_PIN);

/** Estimate synthetic mesh controls, keeping observed Human measures separate. */
export async function estimatePhotoControls(
  profile: (number | null)[],
  models?: string | PhotoModelLoader,
): Promise<IPhotoControlEstimate | null> {
  const fit = await coefficients(models);
  const [controls] = await fit.predict([profile]);
  if (!controls) return null;
  const paired: boolean = profile.slice(PHOTO_FIT_LEVELS.length).some((x: number | null): boolean => x !== null);
  return { controls, errors: (paired ? fit.paired : fit.front).slice() };
}
