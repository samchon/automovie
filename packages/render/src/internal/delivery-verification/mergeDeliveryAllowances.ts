import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { compareDeliveryTimestamps } from "./compareDeliveryTimestamps";
import { DELIVERY_ZERO_TIMESTAMP } from "./DELIVERY_ZERO_TIMESTAMP";
import type { IDeliveryInterval } from "./IDeliveryInterval";
import { validDeliveryTimestamp } from "./validDeliveryTimestamp";

/**
 * Indexes authored half-open windows and joins overlapping or adjoining ranges.
 */
export function mergeDeliveryAllowances(
  authored: readonly IAutoMovieDeliveryContentAudit.IAllowance[],
  filmEnd: IAutoMovieDeliveryContentAudit.ITimestamp,
): Record<IAutoMovieDeliveryContentAudit.Detector, IDeliveryInterval[]> {
  const indexed: Record<
    IAutoMovieDeliveryContentAudit.Detector,
    IDeliveryInterval[]
  > = {
    black: [],
    frozen: [],
    silence: [],
  };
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
    indexed[detector].push({ start, end });
  }
  const detectors: readonly IAutoMovieDeliveryContentAudit.Detector[] = [
    "black",
    "frozen",
    "silence",
  ];
  for (const detector of detectors) {
    const merged: IDeliveryInterval[] = [];
    for (const next of indexed[detector].sort((left, right) =>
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
    indexed[detector] = merged;
  }
  return indexed;
}
