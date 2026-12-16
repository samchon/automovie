import { SITE_BASE } from "../SITE_BASE";
import { PHOTO_FIT_LEVELS } from "./internal/photo-fit/PHOTO_FIT_LEVELS";
import { type IPhotoFit, readPhotoFit } from "./internal/photo-fit/readPhotoFit";
import { predictPhotoModel } from "./internal/photo-fit/tensor";

// The static model belongs to this page load. Never retain a person's mask,
// feature row or fitted controls in the shared promise.
let coefficients: Promise<IPhotoFit> | undefined;

/** Load only on request. A failed download can be retried on the next click. */
async function load(): Promise<IPhotoFit> {
  const response = await fetch(`${SITE_BASE}/models/photo/body-v1.json`, {
    mode: "same-origin", redirect: "error", signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Photo model request failed (${response.status}).`);
  return readPhotoFit(await response.json(), "preview");
}

/** Estimate synthetic mesh controls, keeping observed Human measures separate. */
export async function estimatePhotoControls(
  profile: (number | null)[],
): Promise<{ controls: number[]; errors: number[] } | null> {
  coefficients ??= load().catch((error: unknown) => {
    coefficients = undefined;
    throw error;
  });
  const fit = await coefficients;
  const [controls] = await predictPhotoModel(fit.model, [profile]);
  if (!controls) return null;
  const paired = profile.slice(PHOTO_FIT_LEVELS.length).some(x => x !== null);
  return { controls, errors: (paired ? fit.paired : fit.front).slice() };
}
