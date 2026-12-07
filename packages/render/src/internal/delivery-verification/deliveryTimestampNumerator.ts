import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

/**
 * Returns the numerator of a timestamp expressed in seconds.
 */
export function deliveryTimestampNumerator({
  ticks,
  timeBase,
}: IAutoMovieDeliveryContentAudit.ITimestamp): bigint {
  return BigInt(ticks) * BigInt(timeBase[0]);
}
