import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareHumanTrunkBones } from "../body-kinematics/prepareHumanTrunkBones";
import type { IHumanTrunkRegionInput } from "./IHumanTrunkRegionInput";
import type { IHumanTrunkSurface } from "./IHumanTrunkSurface";
import { prepareHumanTrunkSurfaceOf } from "./prepareHumanTrunkSurfaceOf";

/**
 * One region's world point and unit outward normal on a posture's trunk. Use
 * `prepareHumanTrunkReading` for several regions or rays of one posture.
 */
export function prepareHumanTrunkRegion(
  input: Omit<IHumanTrunkRegionInput, "posture">,
): (posture: IAutoMovieMotionHumanPosture) => IHumanTrunkSurface {
  const frame: IAutoMovieHumanoidSurfaces.IFrame =
    input.body.surfaces.regions[input.region];
  const bones: (
    posture: IAutoMovieMotionHumanPosture,
  ) => readonly IAutoMovieResolvedBone[] = prepareHumanTrunkBones({
    body: input.body,
    bones: [frame.bone],
  });
  const surface: ReturnType<typeof prepareHumanTrunkSurfaceOf> =
    prepareHumanTrunkSurfaceOf(frame);
  return (posture: IAutoMovieMotionHumanPosture): IHumanTrunkSurface =>
    surface(bones(posture)[0]!);
}
