import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsProp } from "../../physics/dynamics/AutoMoviePhysicsProp";

/** End a slide that holds its release frame. */
export function slideAtRest(
  start: number,
  at: () => IAutoMovieMotionFrameSample,
): IAutoMovieResult.ISuccess<AutoMoviePhysicsProp.ISlidePlan, never> {
  return {
    success: true,
    value: {
      start,
      end: start,
      instants: [{ time: start, label: "rest" }],
      rest: start,
      at,
    },
  };
}
