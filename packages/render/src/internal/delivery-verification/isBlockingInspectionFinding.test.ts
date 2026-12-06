import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isBlockingInspectionFinding } from "./isBlockingInspectionFinding";

function finding(
  confidence: IAutoMovieInspectionDiagnostics.IFinding["confidence"],
  category: IAutoMovieInspectionDiagnostics.IFinding["category"],
): IAutoMovieInspectionDiagnostics.IFinding {
  return { check: "collision", key: "a|b", code: "collision.penetration", paths: ["a", "b"], category, confidence, message: "overlap", witness: {} };
}

describe("isBlockingInspectionFinding", (): void => {
  test("blocks a confirmed error", (): void => {
    assert.equal(isBlockingInspectionFinding(finding("confirmed", "error")), true);
  });

  test("passes a candidate error and any warning", (): void => {
    assert.equal(isBlockingInspectionFinding(finding("candidate", "error")), false);
    assert.equal(isBlockingInspectionFinding(finding("confirmed", "warning")), false);
    assert.equal(isBlockingInspectionFinding(finding("candidate", "warning")), false);
  });
});
