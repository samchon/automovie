import type {
  IAutoMovieCaptionGraphemeSegmentationIdentity,
  IAutoMovieCaptionReadabilityMeasurement,
  IAutoMovieCaptionReadabilityOutcome,
  IAutoMovieCaptionReadabilityOutcomeEvaluated,
  IAutoMovieCaptionReadabilityProfile,
} from "@automovie/interface";

import { maximumBoundaryPassed } from "./maximumBoundaryPassed";
import { minimumBoundaryPassed } from "./minimumBoundaryPassed";
import { sameCaptionGraphemeSegmentationIdentity } from "./sameCaptionGraphemeSegmentationIdentity";

/**
 * Judge one cue's measurement against its language's profile: not run without
 * a profile or under another segmentation, else every breached limit in a
 * fixed order.
 */
export function captionReadabilityOutcome(
  measurement: IAutoMovieCaptionReadabilityMeasurement,
  profile: IAutoMovieCaptionReadabilityProfile | undefined,
  actualSegmentation: IAutoMovieCaptionGraphemeSegmentationIdentity,
): IAutoMovieCaptionReadabilityOutcome {
  if (profile === undefined)
    return {
      success: false,
      segmentation: null,
      reason: "caption-readability-profile-not-declared",
    };
  if (
    sameCaptionGraphemeSegmentationIdentity(
      profile.segmentation,
      actualSegmentation,
    ) === false
  )
    return {
      success: false,
      segmentation: profile.segmentation,
      reason: "caption-grapheme-segmentation-unsupported",
    };
  const breaches: IAutoMovieCaptionReadabilityOutcomeEvaluated["breaches"] = [];
  if (
    maximumBoundaryPassed(
      measurement.graphemesPerSecond,
      profile.maxGraphemesPerSecond,
    ) === false
  )
    breaches.push("graphemes-per-second");
  if (
    maximumBoundaryPassed(measurement.lines, profile.maxLinesPerCue) === false
  )
    breaches.push("lines-per-cue");
  if (
    maximumBoundaryPassed(
      measurement.maxLineGraphemes,
      profile.maxGraphemesPerLine,
    ) === false
  )
    breaches.push("graphemes-per-line");
  if (
    minimumBoundaryPassed(
      measurement.durationFrames,
      profile.minDurationFrames,
    ) === false
  )
    breaches.push("duration-frames");
  if (
    measurement.gapBeforeFrames !== null &&
    minimumBoundaryPassed(measurement.gapBeforeFrames, profile.minGapFrames) ===
      false
  )
    breaches.push("gap-frames");
  return {
    success: true,
    profile: profile.id,
    segmentation: profile.segmentation,
    passed: breaches.length === 0,
    breaches,
  };
}
