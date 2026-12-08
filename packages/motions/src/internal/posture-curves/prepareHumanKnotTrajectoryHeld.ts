import type { IHumanKnot } from "./IHumanKnot";
import type { IPrepareHumanKnotTrajectoryTimeline as ITimeline } from "./IPrepareHumanKnotTrajectoryTimeline";
import { prepareHumanKnotTrajectoryRest as prepareRest } from "./prepareHumanKnotTrajectoryRest";

/**
 * The timeline with a knot's hold, where it has one.
 */
export function prepareHumanKnotTrajectoryHeld(
  line: ITimeline,
  knot: IHumanKnot,
  zero: readonly number[],
): ITimeline {
  return knot.dwell > 0
    ? {
        spans: [
          ...line.spans,
          { start: line.end, ...prepareRest(knot.position, zero) },
        ],
        end: line.end + knot.dwell,
      }
    : line;
}
