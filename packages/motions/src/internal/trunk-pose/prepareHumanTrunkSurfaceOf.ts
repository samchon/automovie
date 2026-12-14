import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanTrunkSurface } from "./IHumanTrunkSurface";

/**
 * A region's world point and unit normal, placed on its resolved bone by the
 * engine's surface placement.
 */
export function prepareHumanTrunkSurfaceOf(
  frame: IAutoMovieHumanoidSurfaces.IFrame,
): (bone: IAutoMovieResolvedBone) => IHumanTrunkSurface {
  const place: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  > = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
    frame,
  );
  return (bone: IAutoMovieResolvedBone): IHumanTrunkSurface => {
    const placed: IAutoMovieHumanoidSurfaces.IPlaceResult = place(bone);
    return { point: placed.point, normal: placed.normal };
  };
}
