import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { Foot } from "./Foot";

/** Convert an entry foot to the transform the prepared track holds. */
export function footFrame(foot: Foot): IAutoMovieRigidTransform {
  return { position: foot.ankle, rotation: foot.rotation };
}
