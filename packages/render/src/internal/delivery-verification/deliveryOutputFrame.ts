import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { deliveryTimestampDenominator } from "./deliveryTimestampDenominator";
import { deliveryTimestampNumerator } from "./deliveryTimestampNumerator";

/**
 * Locates the authored delivery frame containing a measured video boundary.
 */
export function deliveryOutputFrame(
  timestamp: IAutoMovieDeliveryContentAudit.ITimestamp,
  [frames, seconds]: IAutoMovieDeliveryContentAudit.Ratio,
): number {
  return Number(
    (deliveryTimestampNumerator(timestamp) * BigInt(frames)) /
      (deliveryTimestampDenominator(timestamp) * BigInt(seconds)),
  );
}
