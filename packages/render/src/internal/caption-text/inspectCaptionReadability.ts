import type {
  IAutoMovieCaptionGraphemeRuntime,
  IAutoMovieCaptionGraphemeSegmentationIdentity,
  IAutoMovieCaptionReadabilityBoundary,
  IAutoMovieCaptionReadabilityMeasurement,
  IAutoMovieCaptionReadabilityOutcome,
  IAutoMovieCaptionReadabilityOutcomeEvaluated,
  IAutoMovieCaptionReadabilityProfile,
  IAutoMovieCaptionReadabilityReport,
  IAutoMovieFilmTimeline,
} from "@automovie/interface";
import { canonicalizeCaptionText } from "./canonicalizeCaptionText";
import { captionLanguageComparisonKey } from "./captionLanguageComparisonKey";

/**
 * Measure and judge every caption using the supplied grapheme runtime and
 * language profiles. Unsupported or missing profiles remain `not-run`.
 *
 * @param timeline The compiled film timeline.
 * @param profiles Readability profiles by language.
 * @param runtime The identity-bearing grapheme segmentation runtime.
 * @returns Measurements and outcomes in cue order.
 */
export function inspectCaptionReadability(
  timeline: IAutoMovieFilmTimeline,
  profiles: readonly IAutoMovieCaptionReadabilityProfile[],
  runtime: IAutoMovieCaptionGraphemeRuntime,
): IAutoMovieCaptionReadabilityReport {
  const profilesByLanguage: Map<string, IAutoMovieCaptionReadabilityProfile> =
    new Map();
  for (const profile of profiles) {
    const languageIdentity: string | null = captionLanguageComparisonKey(
      profile.language,
    );
    if (languageIdentity !== null)
      profilesByLanguage.set(languageIdentity, profile);
  }
  const precedingEndByLanguage: Map<string, number> = new Map();
  return {
    version: 2,
    cues: timeline.tracks.captions.map(
      (
        cue: IAutoMovieFilmTimeline["tracks"]["captions"][number],
      ): IAutoMovieCaptionReadabilityReport["cues"][number] => {
        const lines: string[] = canonicalizeCaptionText(cue.text).split("\n");
        let graphemes: number = 0;
        let maxLineGraphemes: number = 0;
        for (const line of lines) {
          const count: number = countItems(runtime.segment(line));
          graphemes += count;
          if (count > maxLineGraphemes) maxLineGraphemes = count;
        }
        const durationFrames: number = cue.endFrame - cue.startFrame;
        const languageIdentity: string | null = captionLanguageComparisonKey(
          cue.language,
        );
        const precedingEnd: number | undefined =
          languageIdentity === null
            ? undefined
            : precedingEndByLanguage.get(languageIdentity);
        if (languageIdentity !== null)
          precedingEndByLanguage.set(languageIdentity, cue.endFrame);
        const measurement: IAutoMovieCaptionReadabilityMeasurement = {
          cue: cue.id,
          language: cue.language,
          segmentation: runtime.identity,
          graphemes,
          lines: lines.length,
          maxLineGraphemes,
          durationFrames,
          gapBeforeFrames:
            precedingEnd === undefined ? null : cue.startFrame - precedingEnd,
          graphemesPerSecond: (graphemes * timeline.fps) / durationFrames,
        };
        return {
          measurement,
          outcome: captionReadabilityOutcome(
            measurement,
            languageIdentity === null
              ? undefined
              : profilesByLanguage.get(languageIdentity),
            runtime.identity,
          ),
        };
      },
    ),
  };
}

/*
 * Number of items an iterable yields, without materializing them.
 */
function countItems(items: Iterable<unknown>): number {
  let count: number = 0;
  for (const _ of items) count += 1;
  return count;
}

function captionReadabilityOutcome(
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

function sameCaptionGraphemeSegmentationIdentity(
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

function maximumBoundaryPassed(
  value: number,
  boundary: IAutoMovieCaptionReadabilityBoundary,
): boolean {
  return boundary.inclusive ? value <= boundary.value : value < boundary.value;
}

function minimumBoundaryPassed(
  value: number,
  boundary: IAutoMovieCaptionReadabilityBoundary,
): boolean {
  return boundary.inclusive ? value >= boundary.value : value > boundary.value;
}
