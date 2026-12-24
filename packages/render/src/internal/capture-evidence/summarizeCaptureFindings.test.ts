import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { ICaptureFindingSummary } from "./ICaptureFindingSummary";
import { summarizeCaptureFindings } from "./summarizeCaptureFindings";

describe("summarizeCaptureFindings", (): void => {
  /** A one-sample episode at `filmTime` whose finding ranks `rank`. */
  function episode(
    filmTime: number,
    paths: string[],
    rank: number,
  ): IAutoMovieInspectionDiagnostics.IEpisode {
    const observation: IAutoMovieInspectionDiagnostics.IObservation = {
      time: { filmTime },
      finding: {
        check: "reach",
        key: "anna",
        code: "far",
        paths,
        category: "error",
        confidence: "confirmed",
        message: "Too far",
        witness: { rank },
      },
    };
    return {
      scope: "film",
      first: observation,
      worst: observation,
      last: { filmTime },
      samples: 1,
    };
  }

  /** An audit of the episodes. */
  function audit(
    episodes: IAutoMovieInspectionDiagnostics.IEpisode[],
  ): IAutoMovieInspectionDiagnostics.IAudit {
    return {
      episodes,
      coverage: [],
      observedOutputFrames: 4,
      hasBlockingFinding: true,
      unresolvedRequiredCoverage: false,
    };
  }

  test("groups episodes by identity, keeping the worst and every episode", (): void => {
    const a: IAutoMovieInspectionDiagnostics.IEpisode = episode(0, ["anna", "cup"], 1);
    const b: IAutoMovieInspectionDiagnostics.IEpisode = episode(1, ["anna", "cup"], 3);
    const c: IAutoMovieInspectionDiagnostics.IEpisode = episode(2, ["cup", "anna"], 2);
    const summaries: ICaptureFindingSummary[] = [
      ...summarizeCaptureFindings(audit([a, b, c])).values(),
    ];
    assert.equal(summaries.length, 2);
    assert.deepEqual(summaries[0]?.identity, {
      scope: "film",
      check: "reach",
      key: "anna",
      code: "far",
      paths: ["anna", "cup"],
    });
    assert.deepEqual(summaries[0]?.obligation, ["film", "reach", "anna"]);
    assert.deepEqual(summaries[0]?.address, ["film", "reach", "anna", "far", "anna", "cup"]);
    assert.equal(summaries[0]?.worst, b.worst);
    assert.deepEqual(summaries[0]?.episodes, [a, b]);
    assert.deepEqual(summaries[1]?.identity.paths, ["cup", "anna"]);
    assert.deepEqual(summaries[1]?.episodes, [c]);
  });

  test("keeps the earlier witness on a tie", (): void => {
    const a: IAutoMovieInspectionDiagnostics.IEpisode = episode(0, ["anna"], 2);
    const b: IAutoMovieInspectionDiagnostics.IEpisode = episode(1, ["anna"], 2);
    assert.equal(
      [...summarizeCaptureFindings(audit([a, b])).values()][0]?.worst,
      a.worst,
    );
  });

  test("summarizes nothing from an audit without episodes", (): void => {
    assert.equal(summarizeCaptureFindings(audit([])).values().length, 0);
  });
});
