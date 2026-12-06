import type { IAutoMovieCaptionGraphemeSegmentationIdentity } from "@automovie/interface";

/**
 * Whether two grapheme segmentations are the same algorithm, version,
 * granularity and locale, a requested-resolved locale matching on both names.
 */
export function sameCaptionGraphemeSegmentationIdentity(
  left: IAutoMovieCaptionGraphemeSegmentationIdentity,
  right: IAutoMovieCaptionGraphemeSegmentationIdentity,
): boolean {
  return (
    left.algorithm === right.algorithm &&
    left.version === right.version &&
    left.granularity === right.granularity &&
    left.locale.kind === right.locale.kind &&
    (left.locale.kind === "locale-neutral" ||
      (right.locale.kind === "requested-resolved" &&
        left.locale.requested === right.locale.requested &&
        left.locale.resolved === right.locale.resolved))
  );
}
