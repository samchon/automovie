import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { findCaptureFindingUncovered } from "./findCaptureFindingUncovered";
import type { ICaptureFindingSummary } from "./ICaptureFindingSummary";

describe("findCaptureFindingUncovered", (): void => {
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

  /** A one-sample episode at `filmTime` on frame `frame` of a 4 fps grid. */
  function episode(
    frame: number,
    sampledShotClock: boolean,
  ): IAutoMovieInspectionDiagnostics.IEpisode {
    const time: IAutoMovieInspectionDiagnostics.ITime = {
      filmTime: frame / 4,
      outputFrame: frame,
    };
    return {
      scope: "film",
      first: { time, finding: FINDING },
      worst: { time, finding: FINDING },
      last: time,
      samples: 1,
      sampledShotClock,
    };
  }

  /** A summary of the episodes. */
  function summary(
    episodes: IAutoMovieInspectionDiagnostics.IEpisode[],
  ): ICaptureFindingSummary {
    return {
      identity: { scope: "film", check: "reach", key: "anna", code: "far", paths: ["anna"] },
      obligation: '["film","reach","anna"]',
      worst: episodes[0]?.worst ?? { time: { filmTime: 0 }, finding: FINDING },
      episodes,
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

  test("finds nothing when every episode of every summary is covered", (): void => {
    assert.equal(
      findCaptureFindingUncovered(
        [CHECKED],
        summary([episode(1, true)]),
        summary([episode(5, true)]),
      ),
      undefined,
    );
  });

  test("gathers every uncovered span in summary and episode order", (): void => {
    assert.deepEqual(
      findCaptureFindingUncovered(
        [CHECKED],
        summary([episode(1, false), episode(2, true)]),
        summary([episode(5, false)]),
      ),
      {
        cause: "not-sampled",
        uncovered: [
          { start: 0.25, end: 0.25 },
          { start: 1.25, end: 1.25 },
        ],
      },
    );
  });
});
