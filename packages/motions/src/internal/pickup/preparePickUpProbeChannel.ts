import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { bendPickUpCurve } from "./bendPickUpCurve";

type Curve = IAutoMovieMotionHumanPreparedCurve;
type Excess = (curve: Curve) => number;

/**
 * One direct excursion has one original peak, limit and time scale.
 * Repeated rejections of this channel impose the same constraint. In
 * a finite difference only changes to its own offset change this curve.
 * All probes are private to one projection and consumed read-only.
 */
export function preparePickUpProbeChannel(source: Curve, start: number, time: number, end: number) {
  let constraint: Excess | undefined;
  let offset: readonly number[] | undefined;
  let bent: Curve | undefined;
  let measured: number | undefined;
  function curve(change: readonly number[]): Curve {
    if (bent !== undefined && offset !== undefined && offset.length === change.length &&
        offset.every((x: number, i: number): boolean => Object.is(x, change[i]))) return bent;
    offset = change.slice();
    measured = undefined;
    bent = bendPickUpCurve(source, start, time, end, change);
    return bent;
  }
  return {
    curve,
    observe(excess: Excess): void {
      constraint ??= excess;
    },
    excess(change: readonly number[]): number {
      if (constraint === undefined) return 0;
      const probe: Curve = curve(change);
      measured ??= constraint(probe);
      return measured;
    },
    clear(): void {
      constraint = undefined;
      measured = undefined;
      bent = undefined;
      offset = undefined;
    },
  };
}
