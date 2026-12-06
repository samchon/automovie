import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captureFindingIdentityOf } from "./captureFindingIdentityOf";
import type { ICaptureFindingSummary } from "./ICaptureFindingSummary";

describe("captureFindingIdentityOf", (): void => {
  /** A one-episode summary whose worst finding has `category`. */
  function summary(
    category: IAutoMovieInspectionDiagnostics.IFinding["category"],
    code: string,
  ): ICaptureFindingSummary {
    return {
      identity: { scope: "film", check: "reach", key: "anna", code, paths: ["anna"] },
      obligation: '["film","reach","anna"]',
      worst: {
        time: { filmTime: 0 },
        finding: {
          check: "reach",
          key: "anna",
          code,
          paths: ["anna"],
          category,
          confidence: "confirmed",
          message: "Too far",
          witness: {},
        },
      },
      episodes: [],
    };
  }

  test("takes the first summary's identity, as a warning when no worst is an error", (): void => {
    assert.deepEqual(captureFindingIdentityOf(summary("warning", "far")), {
      scope: "film",
      check: "reach",
      key: "anna",
      code: "far",
      paths: ["anna"],
      category: "warning",
    });
  });

  test("counts an error when either round's worst is one", (): void => {
    assert.equal(
      captureFindingIdentityOf(summary("warning", "far"), summary("error", "near"))
        .category,
      "error",
    );
    assert.equal(
      captureFindingIdentityOf(summary("warning", "far"), summary("error", "near"))
        .code,
      "far",
    );
  });
});
