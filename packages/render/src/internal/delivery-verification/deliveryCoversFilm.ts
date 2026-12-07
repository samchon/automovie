import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieDeliveryContentAuditDecodedStream,
} from "@automovie/interface";

import { deliveryMatchesEnd } from "./deliveryMatchesEnd";
import { validDeliveryTimestamp } from "./validDeliveryTimestamp";

/**
 * Checks that decoded evidence starts at zero and continuously covers the
 * commissioned presentation.
 */
export function deliveryCoversFilm(
  media: IAutoMovieDeliveryContentAudit.Media,
  stream: IAutoMovieDeliveryContentAuditDecodedStream,
  filmEnd: IAutoMovieDeliveryContentAudit.ITimestamp,
): boolean {
  return (
    stream.index >= 0 &&
    validDeliveryTimestamp(stream.start) &&
    validDeliveryTimestamp(stream.end) &&
    stream.start.ticks === 0 &&
    stream.end.ticks > 0 &&
    stream.continuous &&
    deliveryMatchesEnd(media, stream, filmEnd)
  );
}
