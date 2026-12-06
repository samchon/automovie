import type {
  IAutoMovieCaptionGraphemeSegmentationIdentity,
  IAutoMovieCaptionReadabilityMeasurement,
  IAutoMovieCaptionReadabilityProfile,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captionReadabilityOutcome } from "./captionReadabilityOutcome";

describe("captionReadabilityOutcome", (): void => {
  const SEGMENTATION: IAutoMovieCaptionGraphemeSegmentationIdentity = {
    algorithm: "uax29",
    version: "15.1",
    granularity: "grapheme",
    locale: { kind: "locale-neutral" },
  };

  const PROFILE: IAutoMovieCaptionReadabilityProfile = {
    id: "broadcast",
    version: 1,
    language: "en",
    segmentation: SEGMENTATION,
    maxGraphemesPerSecond: { value: 17, inclusive: true },
    maxLinesPerCue: { value: 2, inclusive: true },
    maxGraphemesPerLine: { value: 42, inclusive: true },
    minDurationFrames: { value: 24, inclusive: true },
    minGapFrames: { value: 2, inclusive: true },
  };

  const READABLE: IAutoMovieCaptionReadabilityMeasurement = {
    cue: "c1",
    language: "en",
    segmentation: SEGMENTATION,
    graphemes: 34,
    lines: 2,
    maxLineGraphemes: 20,
    durationFrames: 48,
    gapBeforeFrames: 2,
    graphemesPerSecond: 17,
  };

  test("passes a cue on every inclusive boundary", (): void => {
    assert.deepEqual(captionReadabilityOutcome(READABLE, PROFILE, SEGMENTATION), {
      success: true,
      profile: "broadcast",
      segmentation: SEGMENTATION,
      passed: true,
      breaches: [],
    });
  });

  test("names every breached boundary in profile order", (): void => {
    assert.deepEqual(
      captionReadabilityOutcome(
        {
          ...READABLE,
          graphemesPerSecond: 18,
          lines: 3,
          maxLineGraphemes: 43,
          durationFrames: 23,
          gapBeforeFrames: 1,
        },
        PROFILE,
        SEGMENTATION,
      ),
      {
        success: true,
        profile: "broadcast",
        segmentation: SEGMENTATION,
        passed: false,
        breaches: [
          "graphemes-per-second",
          "lines-per-cue",
          "graphemes-per-line",
          "duration-frames",
          "gap-frames",
        ],
      },
    );
  });

  test("skips the gap of a cue without a predecessor", (): void => {
    assert.deepEqual(
      captionReadabilityOutcome({ ...READABLE, gapBeforeFrames: null }, PROFILE, SEGMENTATION),
      {
        success: true,
        profile: "broadcast",
        segmentation: SEGMENTATION,
        passed: true,
        breaches: [],
      },
    );
  });

  test("refuses to evaluate without a profile or under another segmentation", (): void => {
    assert.deepEqual(captionReadabilityOutcome(READABLE, undefined, SEGMENTATION), {
      success: false,
      segmentation: null,
      reason: "caption-readability-profile-not-declared",
    });
    assert.deepEqual(
      captionReadabilityOutcome(READABLE, PROFILE, { ...SEGMENTATION, version: "16.0" }),
      {
        success: false,
        segmentation: SEGMENTATION,
        reason: "caption-grapheme-segmentation-unsupported",
      },
    );
  });
});
