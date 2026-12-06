import type {
  IAutoMovieCaptionGraphemeRuntime,
  IAutoMovieCaptionGraphemeSegmentationIdentity,
  IAutoMovieCaptionReadabilityProfile,
  IAutoMovieCaptionReadabilityReport,
  IAutoMovieFilmTimeline,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { inspectCaptionReadability } from "./inspectCaptionReadability";

type ICaption = IAutoMovieFilmTimeline["tracks"]["captions"][number];

const neutral: IAutoMovieCaptionGraphemeSegmentationIdentity = {
  algorithm: "uax29",
  version: "15",
  granularity: "grapheme",
  locale: { kind: "locale-neutral" },
};

/** One item per code point, so expected counts follow from the text alone. */
const runtime: IAutoMovieCaptionGraphemeRuntime = {
  identity: neutral,
  segment: (value: string): Iterable<unknown> => Array.from(value),
};

function timeline(captions: ICaption[]): IAutoMovieFilmTimeline {
  return {
    version: 1,
    builder: "unit",
    inputFingerprint: "unit",
    sourceDigest: "unit",
    id: "film",
    fps: 10,
    totalFrames: 100,
    segments: [],
    omissions: [],
    tracks: { audio: [], captions, effects: [] },
  };
}

function profile(
  overrides: Partial<IAutoMovieCaptionReadabilityProfile> = {},
): IAutoMovieCaptionReadabilityProfile {
  return {
    id: "en-profile",
    version: 1,
    language: "EN",
    segmentation: neutral,
    maxGraphemesPerSecond: { value: 10, inclusive: true },
    maxLinesPerCue: { value: 2, inclusive: true },
    maxGraphemesPerLine: { value: 5, inclusive: true },
    minDurationFrames: { value: 10, inclusive: true },
    minGapFrames: { value: 2, inclusive: true },
    ...overrides,
  };
}

function cue(id: string, text: string, startFrame: number, endFrame: number, language: string = "en"): ICaption {
  return { id, text, language, startFrame, endFrame };
}

describe("inspectCaptionReadability", (): void => {
  test("measures graphemes per canonical line, duration, gap and rate", (): void => {
    // "ab\r\ncde" canonicalizes to two lines of 2 and 3; 5 graphemes over
    // 10 frames at 10 fps is 5 per second.
    const report: IAutoMovieCaptionReadabilityReport = inspectCaptionReadability(
      timeline([cue("one", "ab\r\ncde", 0, 10), cue("two", "x", 13, 23)]),
      [profile()],
      runtime,
    );
    assert.deepEqual(report.cues[0]?.measurement, {
      cue: "one",
      language: "en",
      segmentation: neutral,
      graphemes: 5,
      lines: 2,
      maxLineGraphemes: 3,
      durationFrames: 10,
      gapBeforeFrames: null,
      graphemesPerSecond: 5,
    });
    assert.equal(report.cues[1]?.measurement.gapBeforeFrames, 3);
    assert.deepEqual(report.cues[0]?.outcome, {
      success: true,
      profile: "en-profile",
      segmentation: neutral,
      passed: true,
      breaches: [],
    });
  });

  test("measures the gap only against the preceding cue of the same language", (): void => {
    const report: IAutoMovieCaptionReadabilityReport = inspectCaptionReadability(
      timeline([cue("en1", "a", 0, 10), cue("fr1", "b", 10, 20, "fr"), cue("en2", "c", 30, 40, "EN")]),
      [],
      runtime,
    );
    assert.deepEqual(
      report.cues.map((entry) => entry.measurement.gapBeforeFrames),
      [null, null, 20],
    );
  });

  test("names each boundary a cue breaches, honoring inclusive and exclusive bounds", (): void => {
    const strict: IAutoMovieCaptionReadabilityProfile = profile({
      maxGraphemesPerSecond: { value: 5, inclusive: false },
      maxLinesPerCue: { value: 1, inclusive: true },
      maxGraphemesPerLine: { value: 3, inclusive: false },
      minDurationFrames: { value: 10, inclusive: false },
      minGapFrames: { value: 3, inclusive: false },
    });
    const report: IAutoMovieCaptionReadabilityReport = inspectCaptionReadability(
      timeline([cue("first", "a", 0, 20), cue("second", "ab\ncde", 23, 33)]),
      [strict],
      runtime,
    );
    assert.deepEqual(report.cues[0]?.outcome, {
      success: true,
      profile: "en-profile",
      segmentation: neutral,
      passed: true,
      breaches: [],
    });
    // 5 graphemes / 1 s equals the exclusive 5, 2 lines exceed 1, 3 graphemes
    // equal the exclusive 3, 10 frames equal the exclusive 10, gap 3 equals
    // the exclusive 3.
    assert.deepEqual(report.cues[1]?.outcome, {
      success: true,
      profile: "en-profile",
      segmentation: neutral,
      passed: false,
      breaches: [
        "graphemes-per-second",
        "lines-per-cue",
        "graphemes-per-line",
        "duration-frames",
        "gap-frames",
      ],
    });
  });

  test("reports not-run without a declared profile or with another segmentation", (): void => {
    const other: IAutoMovieCaptionGraphemeSegmentationIdentity = {
      ...neutral,
      locale: { kind: "requested-resolved", requested: "en", resolved: "en-US" },
    };
    const report: IAutoMovieCaptionReadabilityReport = inspectCaptionReadability(
      timeline([cue("en", "a", 0, 10), cue("de", "b", 20, 30, "de")]),
      [profile({ segmentation: other })],
      runtime,
    );
    assert.deepEqual(report.cues[0]?.outcome, {
      success: false,
      segmentation: other,
      reason: "caption-grapheme-segmentation-unsupported",
    });
    assert.deepEqual(report.cues[1]?.outcome, {
      success: false,
      segmentation: null,
      reason: "caption-readability-profile-not-declared",
    });
  });

  test("matches a requested-resolved segmentation only when both locales agree", (): void => {
    const requested: IAutoMovieCaptionGraphemeSegmentationIdentity = {
      ...neutral,
      locale: { kind: "requested-resolved", requested: "en", resolved: "en-US" },
    };
    const run: (resolved: string) => boolean | undefined = (resolved: string): boolean | undefined =>
      inspectCaptionReadability(
        timeline([cue("en", "a", 0, 10)]),
        [profile({ segmentation: requested })],
        { ...runtime, identity: { ...requested, locale: { kind: "requested-resolved", requested: "en", resolved } } },
      ).cues[0]?.outcome.success;
    assert.equal(run("en-US"), true);
    assert.equal(run("en-GB"), false);
  });
});
