import {
  AutoMovieEngineProduction,
  AutoMovieEngineText,
} from "@automovie/engine";
import type {
  IAutoMovieFilmTimeline,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import type { IFilmCaptionCue } from "./IFilmCaptionCue";
import type { IMillisecondInterval } from "./IMillisecondInterval";
import { serializeWebVttCueTextImplementation } from "./serializeWebVttCueTextImplementation";
import { serializeWebVttIdentifier } from "./serializeWebVttIdentifier";
import { serializeWebVttSingleLineTextImplementation } from "./serializeWebVttSingleLineTextImplementation";
import { webVttCaptionLanguage } from "./webVttCaptionLanguage";
import { webVttLineSetting } from "./webVttLineSetting";
import { webVttTime } from "./webVttTime";

/**
 * Serialize a compiled timeline's caption track as the one canonical WebVTT
 * file its caption deliverable must equal byte for byte.
 *
 * The header carries the timeline id. Cues are ordered by start frame, then end
 * frame, then id in code-unit order, and each cue's frame interval maps to
 * whole milliseconds with nearest rounding on the exact production frame rate.
 * An authored top or bottom placement selects the first or last snapped line of
 * a horizontal cue. Omitted placement uses WebVTT automatic line placement. The
 * payload sits in a `<lang>` span, inside a `<v>` voice span when the cue names
 * a speaker, and every block ends with a blank line. Throws when an id is not a
 * WebVTT identifier, a language is not a well-formed RFC 5646 tag, the
 * timeline's `fps` disagrees with its exact frame rate, or a cue interval is
 * empty or collapses on the millisecond clock, or a placement is unsupported.
 */
export function writeProductionWebVtt(
  timeline: IAutoMovieFilmTimeline,
): string {
  const frameRate: IAutoMovieProductionFrameRate =
    AutoMovieEngineProduction.resolveProductionFrameRate(timeline);
  const cues: IFilmCaptionCue[] = [...timeline.tracks.captions].sort(
    (left: IFilmCaptionCue, right: IFilmCaptionCue): number =>
      left.startFrame - right.startFrame ||
      left.endFrame - right.endFrame ||
      AutoMovieEngineText.compareCodeUnits(left.id, right.id),
  );
  return [
    `WEBVTT ${serializeWebVttIdentifier(timeline.id)}`,
    "",
    ...cues.flatMap((cue: IFilmCaptionCue): string[] => {
      const interval: IMillisecondInterval =
        AutoMovieEngineProduction.productionFrameIntervalToGridTicks({
          startFrame: cue.startFrame,
          endFrame: cue.endFrame,
          frameRate,
          ticksPerSecond: 1_000,
          rounding: "nearest",
        });
      const payload: string = serializeWebVttCueTextImplementation(cue.text);
      return [
        serializeWebVttIdentifier(cue.id),
        `${webVttTime(interval.start)} --> ${webVttTime(interval.end)}${webVttLineSetting(cue)}`,
        `<lang ${webVttCaptionLanguage(cue.language)}>${
          cue.speaker === undefined
            ? payload
            : `<v ${serializeWebVttSingleLineTextImplementation(cue.speaker)}>${payload}</v>`
        }</lang>`,
        "",
      ];
    }),
  ].join("\n");
}
