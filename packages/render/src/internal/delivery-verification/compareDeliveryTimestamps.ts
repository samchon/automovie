import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { deliveryTimestampDenominator } from "./deliveryTimestampDenominator";
import { deliveryTimestampNumerator } from "./deliveryTimestampNumerator";

/**
 * Orders two timestamps without rounding either clock.
 */
export function compareDeliveryTimestamps(
  left: IAutoMovieDeliveryContentAudit.ITimestamp,
  right: IAutoMovieDeliveryContentAudit.ITimestamp,
): number {
  const delta =
    deliveryTimestampNumerator(left) * deliveryTimestampDenominator(right) -
    deliveryTimestampNumerator(right) * deliveryTimestampDenominator(left);
  return delta < 0n ? -1 : delta > 0n ? 1 : 0;
}
