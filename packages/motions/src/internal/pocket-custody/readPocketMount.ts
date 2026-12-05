import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IPocketMount } from "./IPocketMount";
import type { PocketSite } from "./PocketSite";
import { POCKET_REGIONS } from "./POCKET_REGIONS";

/**
 * The mount of a pocket site on a body.
 * Parameter body: The performer's body.
 * Parameter site: The pocket.
 * Returns: The bone and the prop's offset on it.
 */
export function readPocketMount(body: IAutoMovieMotionHumanBody, site: PocketSite): IPocketMount {
  const region: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.regions[POCKET_REGIONS[site]];
  // The prop stands upright in the pocket, its front against the body:
  // its +Y up along the body, its +Z into the region, as a phone slides
  // into a pocket on its edge (a prop stands on its bottom edge with its
  // front toward +Z, `createPhone`).
  const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    region.normal,
    -1,
  );
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      { x: 0, y: 1, z: 0 },
      AutoMovieEngineVector3.scale(inward, inward.y),
    ),
  );
  return {
    bone: region.bone,
    offset: {
      position: region.point,
      rotation: AutoMovieEngineMath.quaternionFromBasis(
        AutoMovieEngineVector3.cross(up, inward),
        up,
        inward,
      ),
    },
  };
}
