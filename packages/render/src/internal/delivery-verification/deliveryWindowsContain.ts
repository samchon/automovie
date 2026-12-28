import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import type { IDeliveryInterval } from "./IDeliveryInterval";
import { compareDeliveryTimestamps } from "./compareDeliveryTimestamps";

/**
 * Locate an instant in sorted, disjoint half-open windows, then walk their
 * boundaries. Check the previous position and its successor before seeking.
 */
export function deliveryWindowsContain(
  windows: readonly IDeliveryInterval[],
  instant: IAutoMovieDeliveryContentAudit.ITimestamp,
  position: number = 0,
): ICursor {
  let index: number = position;
  let high: number = windows.length;
  if (index > 0 && compareDeliveryTimestamps(windows[index - 1]!.end, instant) > 0) {
    high = index;
    index = 0;
  }
  if (index < high && compareDeliveryTimestamps(windows[index]!.end, instant) <= 0) {
    ++index;
    if (index < high && compareDeliveryTimestamps(windows[index]!.end, instant) <= 0)
      while (index < high) {
        const middle: number = Math.floor((index + high) / 2);
        if (compareDeliveryTimestamps(windows[middle]!.end, instant) <= 0)
          index = middle + 1;
        else high = middle;
      }
  }
  const start = windows[index]?.start;
  const inside: boolean = start !== undefined && compareDeliveryTimestamps(start, instant) <= 0;
  const cursor: ICursor = {
    index,
    inside,
    next: inside ? windows[index]!.end : start,
    advance(): void {
      if (cursor.inside) ++cursor.index;
      cursor.inside = !cursor.inside;
      cursor.next = cursor.inside
        ? windows[cursor.index]!.end
        : windows[cursor.index]?.start;
    },
  };
  return cursor;
}

interface ICursor {
  index: number;
  inside: boolean;
  next: IAutoMovieDeliveryContentAudit.ITimestamp | undefined;
  advance(): void;
}
