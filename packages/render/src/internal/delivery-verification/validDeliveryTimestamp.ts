import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { validDeliveryRatio } from "./validDeliveryRatio";

/**
 * Guards exact conversion of a timestamp into a rational number.
 */
export function validDeliveryTimestamp({
  timeBase,
}: IAutoMovieDeliveryContentAudit.ITimestamp): boolean {
  return validDeliveryRatio(timeBase);
}
