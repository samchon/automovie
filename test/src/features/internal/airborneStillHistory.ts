import { AutoMovieEngineMotionAirborneRotation } from "@automovie/engine";
import type {
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { airbornePlaced } from "./airbornePlaced";

/**
 * The shape history of a body that does not change shape: its one part sits at
 * the origin throughout.
 *
 * @param body The body, one part riding the hips.
 * @returns The history of that body over any span.
 */
export function airborneStillHistory(
  body: IAutoMovieResolveCenterOfMass.IModel,
): IAutoMovieIntegrateAirborneRotation.IHistory {
  const bones: IAutoMovieResolvedBones = airbornePlaced(["hips"])([
    { x: 0, y: 0, z: 0 },
  ]);
  return AutoMovieEngineMotionAirborneRotation.prepareHistory(
    body,
    () => bones,
  );
}
