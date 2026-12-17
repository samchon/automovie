import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSwim,
} from "@automovie/interface";

import { SURFACE_SWIM_CUTS } from "./SURFACE_SWIM_CUTS";
import { compileSurfaceSwim } from "./compileSurfaceSwim";

/**
 * Prepare the stroke on its own clock and keep the final relaxed pose.
 *
 * A dog paddle changes position. A falter reaches a breath so a recovery
 * stroke can take over at relax. The stroke ends immersed, as `Base.swim`
 * does, so the swimmer treads water or swims on without entering again.
 */
export function prepareSurfaceSwim(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwim.IParams>,
): ReturnType<typeof compileSurfaceSwim> {
  return compileSurfaceSwim(context, context, {
    interrupts: SURFACE_SWIM_CUTS,
  });
}
