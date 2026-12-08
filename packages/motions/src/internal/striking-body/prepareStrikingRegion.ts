import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanStrikingBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareStrikingRegionPlacement } from "./prepareStrikingRegionPlacement";
import { readStrikingRegionFrame } from "./readStrikingRegionFrame";

/**
 * Place the region's point and outward normal in world coordinates. A tangent
 * offset requires a supported surface ray.
 */
export function prepareStrikingRegion(
  body: IAutoMovieMotionHumanBody,
  region: AutoMovieHumanoidRegion,
  tangent?: IAutoMovieHumanoidSurfaces.ITangent,
): (
  bones: IAutoMovieResolvedBones,
) => IAutoMovieMotionHumanStrikingBody.IRegionResult {
  return prepareStrikingRegionPlacement(
    readStrikingRegionFrame(body, region, tangent),
  );
}
