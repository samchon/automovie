import { SITE_BASE } from "../../../SITE_BASE";
import { shareCoefficients } from "../photo-fit/shareCoefficients";
import { decodeFaceFit } from "./faceModel";

/** Only the public regression data is shared across subjects. */
export const loadFaceFit = shareCoefficients(async () => {
  const response = await fetch(`${SITE_BASE}/models/photo/face-v1.json.gz`, {
    mode: "same-origin", redirect: "error", cache: "no-cache", signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Face model request failed (${response.status}).`);
  return decodeFaceFit(await response.arrayBuffer(), "preview");
});
