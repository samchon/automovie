import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanWipe,
  IAutoMovieResult,
} from "@automovie/interface";

import { wipeSurface } from "../../../internal/tasks/wipeSurface";

/**
 * Hand work on a level surface the performer stands before.
 */
export namespace AutoMovieMotionHumanSurfaceTasks {
  /**
   * Wipe a table, counter or other level surface in circles with the flat palm.
   *
   * The palm lands on the near side of the circle, goes round it and returns.
   * The body leans when the patch lies beyond the standing arm. The preferred
   * working height lies 200 to 250 mm below the elbow (Li, Chang and Zhang
   * 2024, Sensors 24:7056); the scene places the surface.
   *
   * Events: `ready` and `strokeStart` as the palm lands, `strokeEnd` and
   * `relax` as it lifts.
   *
   * @param context The patch, the hand, the number of circles, the manner and
   *   an optional balance.
   * @returns The prepared wipe, or its findings.
   */
  export function wipe(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWipe.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return wipeSurface(context);
  }
}
