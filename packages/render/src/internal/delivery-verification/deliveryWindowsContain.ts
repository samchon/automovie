import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { compareDeliveryTimestamps } from "./compareDeliveryTimestamps";
import type { IDeliveryInterval } from "./IDeliveryInterval";

/**
 * Whether a sorted list of half-open windows contains an instant.
 */
export function deliveryWindowsContain(
  windows: readonly IDeliveryInterval[],
  instant: IAutoMovieDeliveryContentAudit.ITimestamp,
): boolean {
  return windows.some(
    (window) =>
      compareDeliveryTimestamps(window.start, instant) <= 0 &&
      compareDeliveryTimestamps(instant, window.end) < 0,
  );
}
