import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/**
 * Resolve the region in its owning bone frame. An absent or zero tangent
 * offset keeps its centre.
 */
export function readStrikingRegionFrame(
  body: IAutoMovieMotionHumanBody,
  region: AutoMovieHumanoidRegion,
  tangent?: IAutoMovieHumanoidSurfaces.ITangent,
): IAutoMovieHumanoidSurfaces.IFrame {
  return tangent === undefined || (tangent.up === 0 && tangent.out === 0)
    ? body.surfaces.regions[region]
    : AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfaceOffset(
        body.skeleton,
        body.profile,
        region,
      )(tangent);
}
