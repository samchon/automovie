import type { ISupportContactForm } from "./ISupportContactForm";
import type { IAimed } from "./IAimed";
import type { Region } from "./Region";
import { prepareBone } from "./prepareBone";

/**
 * A trunk part's form.
 */
export function prepareTrunk(
  region: Region,
  bearing: RegExp,
  normals: boolean,
): (aimed: IAimed) => ISupportContactForm {
  return prepareBone("hips", region, bearing, normals);
}
