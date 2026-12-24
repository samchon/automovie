import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { DELIVERY_ZERO_TIMESTAMP } from "./DELIVERY_ZERO_TIMESTAMP";
import type { IDeliveryInterval } from "./IDeliveryInterval";
import { compareDeliveryTimestamps } from "./compareDeliveryTimestamps";
import { validDeliveryTimestamp } from "./validDeliveryTimestamp";

/**
 * Indexes authored half-open windows by detector and joins overlapping or
 * adjoining ranges. A detector without a window has no entry.
 */
export function mergeDeliveryAllowances(
  authored: readonly IAutoMovieDeliveryContentAudit.IAllowance[],
  filmEnd: IAutoMovieDeliveryContentAudit.ITimestamp,
): ReadonlyMap<IAutoMovieDeliveryContentAudit.Detector, IDeliveryInterval[]> {
  const indexed: Map<
    IAutoMovieDeliveryContentAudit.Detector,
    IDeliveryInterval[]
  > = new Map();
  for (const { detector, start, end } of authored) {
    if (
      !validDeliveryTimestamp(start) ||
      !validDeliveryTimestamp(end) ||
      compareDeliveryTimestamps(start, DELIVERY_ZERO_TIMESTAMP) < 0 ||
      compareDeliveryTimestamps(start, end) >= 0 ||
      compareDeliveryTimestamps(end, filmEnd) > 0
    )
      throw new Error(
        "A delivery allowance lies outside the commissioned film",
      );
    const windows: IDeliveryInterval[] | undefined = indexed.get(detector);
    if (windows === undefined) indexed.set(detector, [{ start, end }]);
    else windows.push({ start, end });
  }
  for (const [detector, windows] of indexed) {
    const merged: IDeliveryInterval[] = [];
    for (const next of windows.sort((left, right) =>
      compareDeliveryTimestamps(left.start, right.start),
    )) {
      const last = merged.at(-1);
      if (
        last === undefined ||
        compareDeliveryTimestamps(next.start, last.end) > 0
      )
        merged.push(next);
      else if (compareDeliveryTimestamps(next.end, last.end) > 0)
        last.end = next.end;
    }
    indexed.set(detector, merged);
  }
  return indexed;
}
