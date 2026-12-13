import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { humanSwungLegBounds } from "../humanSwungLegBounds";

/**
 * A bone's quadratic coefficients and clinical bounds, in degrees.
 */
export interface IHumanSwungLegBoneKeys {
  bone: AutoMovieHumanoidBone;
  first: readonly [number, number, number];
  travel: readonly [number, number, number];
  offset: readonly [number, number, number];
  limits: ReturnType<typeof humanSwungLegBounds>;
  /** A swinging ankle retains its endpoint dorsiflexion when already loaded. */
  dorsal: number;
}
