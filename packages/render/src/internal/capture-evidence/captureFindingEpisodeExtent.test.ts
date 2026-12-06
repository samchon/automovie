import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captureFindingEpisodeExtent } from "./captureFindingEpisodeExtent";

describe("captureFindingEpisodeExtent", (): void => {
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

  test("spans the first, worst and last instants in any order", (): void => {
    assert.deepEqual(
      captureFindingEpisodeExtent({
        scope: "film",
        first: { time: { filmTime: 1 }, finding: FINDING },
        worst: { time: { filmTime: 3 }, finding: FINDING },
        last: { filmTime: 2 },
        samples: 3,
      }),
      { start: 1, end: 3 },
    );
    assert.deepEqual(
      captureFindingEpisodeExtent({
        scope: "film",
        first: { time: { filmTime: 2 }, finding: FINDING },
        worst: { time: { filmTime: 0.5 }, finding: FINDING },
        last: { filmTime: 2 },
        samples: 1,
      }),
      { start: 0.5, end: 2 },
    );
  });
});
