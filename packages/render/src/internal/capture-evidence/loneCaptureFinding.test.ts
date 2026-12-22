import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { ICaptureFindingSummary } from "./ICaptureFindingSummary";
import { loneCaptureFinding } from "./loneCaptureFinding";

describe("loneCaptureFinding", (): void => {
  const TIME: IAutoMovieInspectionDiagnostics.ITime = {
    filmTime: 0.25,
    outputFrame: 1,
  };

  const WORST: IAutoMovieInspectionDiagnostics.IObservation = {
    time: TIME,
    finding: {
      check: "reach",
      key: "anna",
      code: "far",
      paths: ["anna"],
      category: "error",
      confidence: "confirmed",
      message: "Too far",
      witness: {},
    },
  };

  /** A one-episode summary, sampled when `sampled`. */
  function summary(sampled: boolean): ICaptureFindingSummary {
    return {
      identity: { scope: "film", check: "reach", key: "anna", code: "far", paths: ["anna"] },
      address: ["film", "reach", "anna", "far", "anna"],
      obligation: ["film", "reach", "anna"],
      worst: WORST,
      episodes: [
        {
          scope: "film",
          first: WORST,
          worst: WORST,
          last: TIME,
          samples: 1,
          sampledShotClock: sampled,
        },
      ],
    };
  }

  const CHECKED: IAutoMovieInspectionDiagnostics.ICoverageRange = {
    scope: "film",
    first: { filmTime: 0, outputFrame: 0 },
    last: { filmTime: 1, outputFrame: 4 },
    samples: 5,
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

  test("calls a covered identity only this round has new", (): void => {
    assert.deepEqual(loneCaptureFinding(summary(true), [CHECKED], "current"), {
      ...IDENTITY,
      state: "new",
      earlier: null,
      current: WORST,
    });
  });

  test("calls a covered identity only the earlier round has fixed", (): void => {
    assert.deepEqual(loneCaptureFinding(summary(true), [CHECKED], "earlier"), {
      ...IDENTITY,
      state: "fixed",
      earlier: WORST,
      current: null,
    });
  });

  test("leaves an identity the other round did not check unmatched", (): void => {
    assert.deepEqual(loneCaptureFinding(summary(false), [CHECKED], "earlier"), {
      ...IDENTITY,
      state: "unmatched",
      cause: "not-sampled",
      uncovered: [{ start: 0.25, end: 0.25 }],
      earlier: WORST,
      current: null,
    });
    // A sampled episode no range reaches reports its own grid frame.
    assert.deepEqual(loneCaptureFinding(summary(true), [], "current"), {
      ...IDENTITY,
      state: "unmatched",
      cause: "not-sampled",
      uncovered: [
        {
          start: 0.25 - 0.5 * Number.EPSILON,
          end: 0.25 + 0.5 * Number.EPSILON,
        },
      ],
      earlier: null,
      current: WORST,
    });
  });
});
