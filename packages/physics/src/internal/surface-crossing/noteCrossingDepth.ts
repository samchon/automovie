import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperSum } from "../clearance/upperSum";
import type { ICrossingDepth } from "./ICrossingDepth";
import type { ICrossingRecord } from "./ICrossingRecord";

/**
 * Judge one place and keep it when it tells more than what is kept.
 *
 * A place is beyond what is admitted when it is so by more than the tolerance even if the error
 * made it too deep. When only the error could make it so, the pair stays open. A depth up to the
 * tolerance is a touch and is not told.
 */
export function noteCrossingDepth(record: ICrossingRecord, place: ICrossingDepth): void {
  const { tolerance, error, errorA, errorB, worst }: ICrossingRecord = record;
  const { depth, allowed }: ICrossingDepth = place;
  const high: number = upperSum(depth, -allowed);
  // With no vertex error the upper endpoint decides the strict comparison,
  // including a value that rounded to the tolerance.
  let beyond: boolean = high > tolerance;
  let possible: boolean = beyond;
  if (error > 0 && tolerance !== Infinity && allowed !== Infinity) {
    const low: number = lowerSum(depth, -allowed);
    const sign = AutoMovieGeometryBinary64Operations.binary64SumProductsSign;
    beyond = lowerSum(low, -error) > tolerance ||
      (high > tolerance && sign([[depth], [-allowed], [-errorA], [-errorB], [-tolerance]]) === 1);
    possible = beyond || high > tolerance ||
      (upperSum(high, error) > tolerance &&
        sign([[depth], [-allowed], [errorA], [errorB], [-tolerance]]) === 1);
  }
  if (beyond) {
    const previous = worst === null ? -Infinity : upperSum(worst.depth, -worst.allowed);
    if (worst === null || high > previous ||
        (high === previous &&
          (depth !== worst.depth || allowed !== worst.allowed) &&
          AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
            [depth], [-allowed], [-worst.depth], [worst.allowed],
          ]) === 1))
      record.worst = place;
    return;
  }
  if (possible) record.open = true;
  if (
    place.allowed > 0 &&
    place.depth > tolerance &&
    (record.admitted === null || place.depth > record.admitted.depth)
  )
    record.admitted = place;
}
