import { Singleton } from "tstl";

import { SITE_BASE } from "../SITE_BASE";
import { PHOTO_FIT_LEVELS } from "./internal/photo-fit/PHOTO_FIT_LEVELS";
import { decodePhotoFit } from "./internal/photo-fit/decodePhotoFit";
import { preparePhotoPredictor } from "./internal/photo-fit/tensor/predictPhotoModel";

// The static model belongs to this page load. Never retain a person's mask,
// feature row or fitted controls in the shared promise.
let coefficients = new Singleton(load);

/** Load only on request. A failed download can be retried on the next click. */
async function load() {
  try {
    const response = await fetch(`${SITE_BASE}/models/photo/body-v1.json.gz`, {
      mode: "same-origin", redirect: "error", cache: "no-cache", signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`Photo model request failed (${response.status}).`);
    const { model, front, paired } = await decodePhotoFit(await response.arrayBuffer(), "preview");
    return { predict: preparePhotoPredictor(model), front, paired };
  } catch (error) {
    // Singleton stores the promise itself. Retire a rejected load once,
    // inside the initializer, before notifying the callers sharing it.
    coefficients = new Singleton(load);
    throw error;
  }
}

/** Estimate synthetic mesh controls, keeping observed Human measures separate. */
export async function estimatePhotoControls(
  profile: (number | null)[],
): Promise<{ controls: number[]; errors: number[] } | null> {
  const fit = await coefficients.get();
  const [controls] = await fit.predict([profile]);
  if (!controls) return null;
  const paired = profile.slice(PHOTO_FIT_LEVELS.length).some(x => x !== null);
  return { controls, errors: (paired ? fit.paired : fit.front).slice() };
}
