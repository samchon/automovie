import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanNavigation } from "../../primitives/human/authoring/navigation/AutoMovieMotionHumanNavigation";
import type { prepareLocomotion } from "../step/prepareLocomotion";

/** Fit a shorter continuous part of the same route to the available clock. */
export function prepareNavigationPrefix(
  path: AutoMovieMotionHumanNavigation.IPath,
  available: number,
  prepare: (
    waypoints: AutoMovieMotionHumanNavigation.IPath["waypoints"],
  ) => ReturnType<typeof prepareLocomotion>,
): IAutoMovieResult.ISuccess<IAutoMovieMotionHumanStep.IPreparedLocomotion, IAutoMovieMotionError> | undefined {
  let from: IAutoMovieVector3 = path.origin;
  let length: number = 0;
  const spans = path.waypoints.flatMap((to) => {
    const delta: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(to, from);
    const span: number = AutoMovieCoreVector3.length(delta);
    const start: number = length;
    const origin: IAutoMovieVector3 = from;
    from = to;
    length += span;
    return span === 0 ? [] : [{ origin, to, start, span, delta }];
  });
  function at(
    distance: number,
  ): AutoMovieMotionHumanNavigation.IPath["waypoints"] {
    const sequence: IAutoMovieVector3[] = [];
    for (const { origin, to, start, span, delta } of spans) {
      if (distance <= start + span) {
        sequence.push(
          AutoMovieCoreVector3.addScaled(
            origin,
            delta,
            (distance - start) / span,
          ),
        );
        break;
      }
      sequence.push(to);
    }
    return sequence;
  }

  let lower: number = 0;
  let upper: number = length;
  let fitted: IAutoMovieResult.ISuccess<IAutoMovieMotionHumanStep.IPreparedLocomotion, IAutoMovieMotionError> | undefined;
  // Only save measured fits. A discrete gait can change its footfall count
  // as the tested distance changes. No trial can extend beyond a verified leg.
  while (upper - lower > AutoMovieCoreFilmTolerance.SITE) {
    const middle: number = lower + (upper - lower) / 2;
    if (!(lower < middle && middle < upper)) break;
    const next: ReturnType<typeof prepare> = prepare(at(middle));
    if (next.success && next.value.end <= available) {
      fitted = next;
      lower = middle;
    } else upper = middle;
  }
  return fitted;
}
