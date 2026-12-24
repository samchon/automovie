import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

/**
 * Whether a detector may report on a medium: it has settings, and they do not
 * give it the other medium.
 */
export function deliveryDetectorJudges(
  detector: IAutoMovieDeliveryContentAudit.Detector,
  media: IAutoMovieDeliveryContentAudit.Media,
  thresholds: IAutoMovieDeliveryContentAudit.IThresholds,
): boolean {
  if (!Object.hasOwn(thresholds, detector)) return false;
  const judged: IAutoMovieDeliveryContentAudit.Media | undefined =
    thresholds[detector]?.media ?? DEFAULT_MEDIA.get(detector);
  return judged === undefined || judged === media;
}

/** The medium of the detectors whose settings need not state one. */
const DEFAULT_MEDIA: ReadonlyMap<
  IAutoMovieDeliveryContentAudit.Detector,
  IAutoMovieDeliveryContentAudit.Media
> = new Map([
  ["black", "video"],
  ["frozen", "video"],
  ["silence", "audio"],
]);
