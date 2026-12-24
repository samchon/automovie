import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { carriedCaptureFinding } from "./carriedCaptureFinding";
import type { ICaptureFindingSummary } from "./ICaptureFindingSummary";

describe("carriedCaptureFinding", (): void => {
  /** An observation on frame `frame` of a 4 fps grid, ranking `rank`. */
  function observation(
    frame: number,
    rank: number,
  ): IAutoMovieInspectionDiagnostics.IObservation {
    return {
      time: { filmTime: frame / 4, outputFrame: frame },
      finding: {
        check: "reach",
        key: "anna",
        code: "far",
        paths: ["anna"],
        category: "error",
        confidence: "confirmed",
        message: "Too far",
        witness: { rank },
      },
    };
  }

  /** A one-sample summary at `frame`, sampled when `sampled`. */
  function summary(
    frame: number,
    rank: number,
    sampled: boolean = true,
  ): ICaptureFindingSummary {
    const worst: IAutoMovieInspectionDiagnostics.IObservation = observation(frame, rank);
    return {
      identity: { scope: "film", check: "reach", key: "anna", code: "far", paths: ["anna"] },
      address: ["film", "reach", "anna", "far", "anna"],
      obligation: ["film", "reach", "anna"],
      worst,
      episodes: [
        {
          scope: "film",
          first: worst,
          worst,
          last: worst.time,
          samples: 1,
          sampledShotClock: sampled,
        },
      ],
    };
  }

  const CHECKED: IAutoMovieInspectionDiagnostics.ICoverageRange = {
    scope: "film",
    first: { filmTime: 0, outputFrame: 0 },
    last: { filmTime: 2, outputFrame: 8 },
    samples: 9,
    sampledShotClock: true,
    coverage: { check: "reach", key: "anna", required: true, success: true },
  };

  const IDENTITY = {
    scope: "film",
    check: "reach",
    key: "anna",
    code: "far",
    paths: ["anna"],
    category: "error",
  };

  test("compares the worst witnesses of mutually checked episodes", (): void => {
    const old: ICaptureFindingSummary = summary(1, 1);
    const now: ICaptureFindingSummary = summary(2, 3);
    assert.deepEqual(carriedCaptureFinding(old, now, [CHECKED], [CHECKED]), {
      ...IDENTITY,
      earlier: old.worst,
      current: now.worst,
      state: "carried",
      change: "worse",
    });
    assert.deepEqual(carriedCaptureFinding(now, old, [CHECKED], [CHECKED]), {
      ...IDENTITY,
      earlier: now.worst,
      current: old.worst,
      state: "carried",
      change: "better",
    });
  });

  test("calls an equal rank the same", (): void => {
    const old: ICaptureFindingSummary = summary(1, 2);
    const now: ICaptureFindingSummary = summary(5, 2);
    assert.deepEqual(carriedCaptureFinding(old, now, [CHECKED], [CHECKED]), {
      ...IDENTITY,
      earlier: old.worst,
      current: now.worst,
      state: "carried",
      change: "same",
    });
  });

  test("leaves the pair unmatched with the current round's gaps first", (): void => {
    const old: ICaptureFindingSummary = summary(1, 1, false);
    const now: ICaptureFindingSummary = summary(5, 1, false);
    assert.deepEqual(carriedCaptureFinding(old, now, [CHECKED], [CHECKED]), {
      ...IDENTITY,
      earlier: old.worst,
      current: now.worst,
      state: "unmatched",
      cause: "not-sampled",
      uncovered: [
        { start: 0.25, end: 0.25 },
        { start: 1.25, end: 1.25 },
        { start: 0.25, end: 0.25 },
        { start: 1.25, end: 1.25 },
      ],
    });
  });
});
