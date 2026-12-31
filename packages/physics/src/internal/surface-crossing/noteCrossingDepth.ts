import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import { upperSum } from "../clearance/upperSum";
import type { ICrossingDepth } from "./ICrossingDepth";
import type { ICrossingRecord } from "./ICrossingRecord";
import { isCrossingBeyond } from "./isCrossingBeyond";

/**
 * Judge one place and keep it when it tells more than what is kept.
 *
 * Where only the errors could make a place lie beyond what is admitted, the pair stays open. A
 * depth up to the tolerance is a touch and is not told.
 */
export function noteCrossingDepth(record: ICrossingRecord, place: ICrossingDepth): void {
  const { tolerance, worst }: ICrossingRecord = record;
  const { depth, allowed }: ICrossingDepth = place;
  const beyond: boolean | null = isCrossingBeyond(record, place);
  if (beyond === true) {
    const high: number = upperSum(depth, -allowed);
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
  if (beyond === null) record.open = true;
  if (
    place.allowed > 0 &&
    place.depth > tolerance &&
    (record.admitted === null || place.depth > record.admitted.depth)
  )
    record.admitted = place;
}
