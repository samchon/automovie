import type {
  IAutoMovieCaptionGraphemeRuntime,
  IAutoMovieCaptionReadabilityMeasurement,
  IAutoMovieCaptionReadabilityProfile,
  IAutoMovieCaptionReadabilityReport,
  IAutoMovieFilmTimeline,
} from "@automovie/interface";

import { canonicalizeCaptionText } from "./canonicalizeCaptionText";
import { captionLanguageComparisonKey } from "./captionLanguageComparisonKey";
import { captionReadabilityOutcome } from "./captionReadabilityOutcome";
import { countIterableItems } from "./countIterableItems";

/**
 * Measure caption readability in cue order.
 *
 * Report `not-run` for unsupported or missing language profiles.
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
          const count: number = countIterableItems(runtime.segment(line));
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
