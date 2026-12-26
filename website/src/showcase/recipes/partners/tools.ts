import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieInstantReference } from "@automovie/interface";
import { AutoMovieMotionContact, AutoMovieMotionToolUse } from "@automovie/motions";

import { FREE, START } from "../../catalog/stage";
import { grip, reach } from "./handling";

export function hold(
  actor: string, side: AutoMovieBodySide, site: IAutoMovieFrameReference,
  radius = 0, from: IAutoMovieInstantReference = START,
) {
  return AutoMovieMotionContact.hold({
    id: actor + side, from, ...grip(actor, side, site, radius), lasts: null, stance: FREE,
  });
}

/** Each pass starts and ends at the same frame. Interior stops divide the work beat. */
export function stroke(
  end: IAutoMovieFrameReference,
  ready: IAutoMovieFrameReference,
  arc: readonly [IAutoMovieFrameReference, ...IAutoMovieFrameReference[]],
  count: number, period: number, from: IAutoMovieInstantReference = START,
) {
  const [first, ...later] = arc;
  return AutoMovieMotionToolUse.useTool({
    id: "work", from, bearings: [], balanced: [], ready: reach(end, ready, 0.75),
    stroke: {
      count, period: { least: period, most: period }, touches: [],
      places: [
        { end, target: first, share: 1 / (arc.length + 1), sets: null },
        ...later.map((target, index) => ({
          end, target, share: (index + 2) / (arc.length + 1), sets: null,
        })),
        { end, target: ready, share: 1, sets: null },
      ],
    },
    returns: null,
  });
}
