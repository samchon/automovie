import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseHold } from "./ILooseHold";

/**
 * Read whether a hold makes one point of two for a whole request.
 *
 * Nothing leaves them a direction, a distance or an end in time. While such a hold still closes, its ends stand apart
 * only until they are drawn together.
 *
 * @param interval The seconds of the request.
 */
export function joinsPoints(
  { a, b, over, gap, directions, rows, breaks, during }: ILooseHold,
  { start, end }: IAutoMovieMotionInterval,
): boolean {
  return gap === undefined && over === undefined && rows.length === 0 && breaks === null &&
    directions.length === 9 && during.start <= start && during.end >= end && [a, b].every(isPoint);
}

/** Whether an end is one point itself, and no place beside it. */
function isPoint({ points, weights, made, along, site }: ILooseEnd): boolean {
  return points.length === 1 &&
    weights[0] === 1 &&
    !made &&
    !along &&
    !site?.offset;
}
