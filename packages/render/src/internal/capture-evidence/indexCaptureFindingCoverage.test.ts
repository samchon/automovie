import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
    const indexed: Map<string, IAutoMovieInspectionDiagnostics.ICoverageRange[]> =
      indexCaptureFindingCoverage(
        audit([first, other, second]),
        new Set(['["film","reach","anna"]']),
      );
    assert.deepEqual([...indexed.keys()], ['["film","reach","anna"]']);
    assert.deepEqual(indexed.get('["film","reach","anna"]'), [first, second]);
  });

  test("indexes nothing without obligations", (): void => {
    assert.equal(
      indexCaptureFindingCoverage(audit([range("reach", "anna", 0)]), new Set())
        .size,
      0,
    );
  });
});
