import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { indexCaptureFindingCoverage } from "./indexCaptureFindingCoverage";

describe("indexCaptureFindingCoverage", (): void => {
  /** A checked coverage range of `check` over `key`. */
  function range(
    check: string,
    key: string,
    filmTime: number,
  ): IAutoMovieInspectionDiagnostics.ICoverageRange {
    return {
      scope: "film",
      first: { filmTime },
      last: { filmTime },
      samples: 1,
      coverage: { check, key, required: true, success: true },
    };
  }

  /** An audit of the coverage ranges. */
  function audit(
    coverage: IAutoMovieInspectionDiagnostics.ICoverageRange[],
  ): IAutoMovieInspectionDiagnostics.IAudit {
    return {
      episodes: [],
      coverage,
      observedOutputFrames: 4,
      hasBlockingFinding: false,
      unresolvedRequiredCoverage: false,
    };
  }

  test("indexes only the asked obligations, in first-observation order", (): void => {
    const first: IAutoMovieInspectionDiagnostics.ICoverageRange = range("reach", "anna", 0);
    const other: IAutoMovieInspectionDiagnostics.ICoverageRange = range("reach", "ben", 0);
    const second: IAutoMovieInspectionDiagnostics.ICoverageRange = range("reach", "anna", 1);
    const indexed: ReturnType<typeof indexCaptureFindingCoverage> =
      indexCaptureFindingCoverage(audit([first, other, second]), [
        ["film", "reach", "anna"],
        ["film", "reach", "cleo"],
        ["film", "reach", "anna"],
      ]);
    assert.deepEqual(indexed.values(), [[first, second], []]);
    assert.deepEqual(indexed.get(["film", "reach", "anna"]), [first, second]);
    assert.equal(indexed.get(["film", "reach", "ben"]), undefined);
  });

  test("indexes nothing without obligations", (): void => {
    assert.deepEqual(
      indexCaptureFindingCoverage(audit([range("reach", "anna", 0)]), []).values(),
      [],
    );
  });
});
