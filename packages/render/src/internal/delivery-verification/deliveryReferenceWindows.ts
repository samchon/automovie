import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import type { IDeliveryInterval } from "./IDeliveryInterval";
import { compareDeliveryTimestamps } from "./compareDeliveryTimestamps";
import { deliveryCoversFilm } from "./deliveryCoversFilm";
import { deliveryDetectorJudges } from "./deliveryDetectorJudges";
import { mergeDeliveryAllowances } from "./mergeDeliveryAllowances";
import { validDeliveryTimestamp } from "./validDeliveryTimestamp";

/**
 * Indexes the drawn source's own detector intervals for one medium, clipped to
 * the film. Returns null when the reference does not completely cover the film,
 * so no interval can be attributed to it.
 */
export function deliveryReferenceWindows(
  media: IAutoMovieDeliveryContentAudit.Media,
  reference: IAutoMovieDeliveryContentAudit.IStream | undefined,
  filmEnd: IAutoMovieDeliveryContentAudit.ITimestamp,
  thresholds: IAutoMovieDeliveryContentAudit.IThresholds,
): ReadonlyMap<
  IAutoMovieDeliveryContentAudit.Detector,
  IDeliveryInterval[]
> | null {
  if (
    reference?.success !== true ||
    !deliveryCoversFilm(media, reference, filmEnd)
  )
    return null;
  const windows: IAutoMovieDeliveryContentAudit.IAllowance[] = [];
  for (const observation of reference.observations) {
    const end = observation.end ?? reference.end;
    if (
      !deliveryDetectorJudges(observation.detector, media, thresholds) ||
      !validDeliveryTimestamp(observation.start) ||
      !validDeliveryTimestamp(end) ||
      observation.start.ticks < 0 ||
      compareDeliveryTimestamps(observation.start, end) >= 0 ||
      compareDeliveryTimestamps(end, reference.end) > 0
    )
      return null;
    const clipped = compareDeliveryTimestamps(end, filmEnd) > 0 ? filmEnd : end;
    if (compareDeliveryTimestamps(observation.start, clipped) < 0)
      windows.push({
        detector: observation.detector,
        start: observation.start,
        end: clipped,
      });
  }
  return mergeDeliveryAllowances(windows, filmEnd);
}
