import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IHumanMinimumJerkSplineDerivatives } from "./IHumanMinimumJerkSplineDerivatives";
import type { IPrepareHumanKnotTrajectorySpan as ISpan } from "./IPrepareHumanKnotTrajectorySpan";
import { humanMinimumJerkSplineDerivatives } from "./humanMinimumJerkSplineDerivatives";
import type { IHumanQuinticSegmentSegment } from "./quintic/IHumanQuinticSegmentSegment";
import type { IHumanQuinticSegmentState } from "./quintic/IHumanQuinticSegmentState";
import { humanQuinticSegmentPrepare } from "./quintic/humanQuinticSegmentPrepare";
import { prepareHumanQuinticSegmentPosition } from "./quintic/prepareHumanQuinticSegmentPosition";
import { prepareHumanQuinticSegmentState } from "./quintic/prepareHumanQuinticSegmentState";

/**
 * A piece through knots at given seconds.
 */
export function prepareHumanKnotTrajectoryFixed(
  times: readonly number[],
  positions: readonly (readonly number[])[],
): ISpan {
  const derived: readonly IHumanMinimumJerkSplineDerivatives[] =
    humanMinimumJerkSplineDerivatives(times, positions);
  const segments: IHumanQuinticSegmentSegment[] = times
    .slice(1)
    .map(
      (time: number, j: number): IHumanQuinticSegmentSegment =>
        humanQuinticSegmentPrepare(
          {
            position: positions[j]!,
            velocity: derived[j]!.velocity,
            acceleration: derived[j]!.acceleration,
          },
          {
            position: positions[j + 1]!,
            velocity: derived[j + 1]!.velocity,
            acceleration: derived[j + 1]!.acceleration,
          },
          time - times[j]!,
        ),
    );
  const find: (t: number) => number = AutoMovieEngineKeyframeSearch.prepareSegment(
    times.length,
    (index: number): number => times[index]!,
    "next",
  );
  const placed: ReturnType<typeof prepareHumanQuinticSegmentPosition>[] = segments.map(
    (segment: IHumanQuinticSegmentSegment) =>
      prepareHumanQuinticSegmentPosition(segment),
  );
  const stated: ReturnType<typeof prepareHumanQuinticSegmentState>[] = segments.map(
    (segment: IHumanQuinticSegmentSegment) =>
      prepareHumanQuinticSegmentState(segment),
  );
  return {
    start: times[0]!,
    quintics: segments,
    position: (t: number): number[] => {
      const j: number = find(t);
      return placed[j]!(t - times[j]!);
    },
    state: (t: number): IHumanQuinticSegmentState => {
      const j: number = find(t);
      return stated[j]!(t - times[j]!);
    },
  };
}
