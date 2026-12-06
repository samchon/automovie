import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameCoverage } from "./sameCoverage";

describe("sameCoverage", (): void => {
  test("matches equal checked and unchecked coverages and distinguishes policy, paths or reason changes", (): void => {
    const checked: IAutoMovieInspectionDiagnostics.ICoverage = {
      check: "collision",
      key: "k1",
      required: true,
      success: true,
      basis: "static",
      paths: ["hero/hand", "prop/cup"],
    };
    assert.equal(sameCoverage(checked, { ...checked, paths: ["hero/hand", "prop/cup"] }), true);
    assert.equal(sameCoverage(checked, { ...checked, required: false }), false);
    assert.equal(sameCoverage(checked, { ...checked, paths: ["hero/hand"] }), false);

    const deferred: IAutoMovieInspectionDiagnostics.ICoverage = {
      check: "collision",
      key: "k1",
      required: true,
      success: false,
      type: "deferred",
      basis: "static",
      reason: "budget",
    };
    assert.equal(sameCoverage(deferred, { ...deferred }), true);
    assert.equal(sameCoverage(deferred, { ...deferred, reason: "missing" }), false);
    assert.equal(sameCoverage(checked, deferred), false);
  });
});
