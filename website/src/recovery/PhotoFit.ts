import { SITE_BASE } from "../SITE_BASE";
import { PHOTO_FIT_LEVELS } from "./internal/photo-fit/PHOTO_FIT_LEVELS";
import { preparePhotoFit } from "./internal/photo-fit/preparePhotoFit";

// The static model belongs to this page load. Never retain a person's mask,
// feature row or fitted controls in the shared promise.
const coefficients = preparePhotoFit(async (): Promise<ArrayBuffer> => {
  const response = await fetch(`${SITE_BASE}/models/photo/body-v1.json.gz`, {
    mode: "same-origin", redirect: "error", cache: "no-cache", signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Photo model request failed (${response.status}).`);
  return response.arrayBuffer();
});

/** Estimate synthetic mesh controls, keeping observed Human measures separate. */
export async function estimatePhotoControls(
  profile: (number | null)[],
): Promise<{ controls: number[]; errors: number[] } | null> {
  const fit = await coefficients();
  const [controls] = await fit.predict([profile]);
  if (!controls) return null;
  const paired = profile.slice(PHOTO_FIT_LEVELS.length).some(x => x !== null);
  return { controls, errors: (paired ? fit.paired : fit.front).slice() };
}
