import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { deliveryTimestampDenominator } from "./deliveryTimestampDenominator";
import { deliveryTimestampNumerator } from "./deliveryTimestampNumerator";

/**
 * Checks an interval against a duration without rounding its boundaries.
 */
export function deliveryDurationAtLeast(
  start: IAutoMovieDeliveryContentAudit.ITimestamp,
  end: IAutoMovieDeliveryContentAudit.ITimestamp,
  minimum: IAutoMovieDeliveryContentAudit.ITimestamp,
): boolean {
  const duration =
    deliveryTimestampNumerator(end) * deliveryTimestampDenominator(start) -
    deliveryTimestampNumerator(start) * deliveryTimestampDenominator(end);
  return (
    duration * deliveryTimestampDenominator(minimum) >=
    deliveryTimestampNumerator(minimum) *
      deliveryTimestampDenominator(start) *
      deliveryTimestampDenominator(end)
  );
}
