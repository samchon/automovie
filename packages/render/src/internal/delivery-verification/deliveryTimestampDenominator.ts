import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

/**
 * Returns the denominator of a timestamp expressed in seconds.
 */
export function deliveryTimestampDenominator({
  timeBase,
}: IAutoMovieDeliveryContentAudit.ITimestamp): bigint {
  return BigInt(timeBase[1]);
}
