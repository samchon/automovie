import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { isUnresolvedRequiredCoverage } from "./isUnresolvedRequiredCoverage";

function unperformed(
  required: boolean,
  type: IAutoMovieInspectionDiagnostics.IUnperformedCoverage["type"],
): IAutoMovieInspectionDiagnostics.ICoverage {
  return { check: "collision", key: "a|b", required, success: false, type, reason: "not sampled" };
}

describe("isUnresolvedRequiredCoverage", (): void => {
  test("flags a required check that was deferred or unsupported", (): void => {
    assert.equal(isUnresolvedRequiredCoverage(unperformed(true, "deferred")), true);
    assert.equal(isUnresolvedRequiredCoverage(unperformed(true, "unsupported")), true);
  });

  test("passes a required check that was excluded or performed", (): void => {
    assert.equal(isUnresolvedRequiredCoverage(unperformed(true, "excluded")), false);
    assert.equal(isUnresolvedRequiredCoverage({ check: "collision", key: "a|b", required: true, success: true }), false);
  });

  test("passes an optional check whatever its outcome", (): void => {
    assert.equal(isUnresolvedRequiredCoverage(unperformed(false, "deferred")), false);
    assert.equal(isUnresolvedRequiredCoverage(unperformed(false, "unsupported")), false);
  });
});
