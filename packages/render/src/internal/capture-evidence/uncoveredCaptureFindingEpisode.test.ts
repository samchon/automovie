import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { uncoveredCaptureFindingEpisode } from "./uncoveredCaptureFindingEpisode";

describe("uncoveredCaptureFindingEpisode", (): void => {
  /** All clocks run at 4 fps, so frame f lies at f / 4 s exactly. */
  function at(frame: number): IAutoMovieInspectionDiagnostics.ITime {
    return { filmTime: frame / 4, outputFrame: frame };
  }

  const FINDING: IAutoMovieInspectionDiagnostics.IFinding = {
    check: "reach",
    key: "anna",
    code: "far",
    paths: ["anna"],
    category: "error",
    confidence: "confirmed",
    message: "Too far",
    witness: {},
  };

  /** An episode on sampled frames `first`..`last`. */
  function episode(
    first: number,
    last: number,
    sampledShotClock: boolean = true,
  ): IAutoMovieInspectionDiagnostics.IEpisode {
    return {
      scope: "film",
      first: { time: at(first), finding: FINDING },
      worst: { time: at(first), finding: FINDING },
      last: at(last),
      samples: last - first + 1,
      sampledShotClock,
    };
  }

  /** A sampled coverage range over frames `first`..`last`. */
  function range(
    first: number,
    last: number,
    coverage: IAutoMovieInspectionDiagnostics.ICoverage = {
      check: "reach",
      key: "anna",
      required: true,
      success: true,
    },
  ): IAutoMovieInspectionDiagnostics.ICoverageRange {
    return {
      scope: "film",
      first: at(first),
      last: at(last),
      samples: last - first + 1,
      sampledShotClock: true,
      coverage,
    };
  }

  test("finds an episode inside one checked range covered", (): void => {
    assert.equal(uncoveredCaptureFindingEpisode([range(0, 8)], episode(2, 4)), undefined);
  });

  test("finds an episode across abutting checked ranges covered", (): void => {
    assert.equal(
      uncoveredCaptureFindingEpisode([range(0, 2), range(3, 8)], episode(2, 4)),
      undefined,
    );
  });

  test("reports the frames no checked range reaches on the output grid", (): void => {
    // Frames 3 and 4 lie between 0.75 s and 1 s.
    assert.deepEqual(uncoveredCaptureFindingEpisode([range(0, 2)], episode(2, 4)), {
      cause: "not-sampled",
      uncovered: [{ start: 0.75 - 1.5 * Number.EPSILON, end: 1 + 2 * Number.EPSILON }],
    });
  });

  test("names an open coverage status over the uncovered frames", (): void => {
    assert.deepEqual(
      uncoveredCaptureFindingEpisode(
        [
          range(0, 8, {
            check: "reach",
            key: "anna",
            required: true,
            success: false,
            type: "deferred",
            reason: "later",
          }),
        ],
        episode(2, 4),
      ),
      {
        cause: "deferred",
        uncovered: [{ start: 0.5 - Number.EPSILON, end: 1 + 2 * Number.EPSILON }],
      },
    );
  });

  test("reports an unsampled episode's whole extent", (): void => {
    assert.deepEqual(uncoveredCaptureFindingEpisode([range(0, 8)], episode(2, 4, false)), {
      cause: "not-sampled",
      uncovered: [{ start: 0.5, end: 1 }],
    });
  });

  test("matches a lone sample at a range's recorded endpoint regardless of rate", (): void => {
    const sparse: IAutoMovieInspectionDiagnostics.ICoverageRange = {
      scope: "film",
      first: at(3),
      last: at(8),
      samples: 3,
      coverage: { check: "reach", key: "anna", required: true, success: true },
    };
    assert.equal(uncoveredCaptureFindingEpisode([sparse], episode(3, 3)), undefined);
  });
});
