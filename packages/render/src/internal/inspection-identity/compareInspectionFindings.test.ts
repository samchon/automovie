import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { compareInspectionFindings } from "./compareInspectionFindings";

describe("compareInspectionFindings", (): void => {
  function finding(
    confidence: IAutoMovieInspectionDiagnostics.IFinding["confidence"],
    category: IAutoMovieInspectionDiagnostics.IFinding["category"],
    rank?: number,
  ): IAutoMovieInspectionDiagnostics.IFinding {
    return {
      check: "contact",
      key: "hand+cup",
      code: "scene.contact",
      paths: ["hand", "cup"],
      category,
      confidence,
      message: "",
      witness: rank === undefined ? {} : { rank },
    };
  }

  test("orders by confidence, then error category, then witness rank", (): void => {
    // Each row's first observation is the worse one; the earlier key decides
    // even when every later key points the other way.
    const worse: readonly (readonly [string, IAutoMovieInspectionDiagnostics.IFinding, IAutoMovieInspectionDiagnostics.IFinding])[] = [
      ["confirmed over candidate", finding("confirmed", "warning"), finding("candidate", "error", 9)],
      ["error over warning", finding("candidate", "error"), finding("candidate", "warning", 9)],
      ["larger rank", finding("confirmed", "error", 3), finding("confirmed", "error", 2)],
      ["any rank over none", finding("confirmed", "error", -5), finding("confirmed", "error")],
    ];
    for (const [name, current, previous] of worse) {
      assert.equal(compareInspectionFindings(current, previous), 1, name);
      assert.equal(compareInspectionFindings(previous, current), -1, `${name}, reversed`);
    }
  });

  test("ties observations that agree on every key", (): void => {
    assert.equal(compareInspectionFindings(finding("candidate", "warning", 2), finding("candidate", "warning", 2)), 0);
    assert.equal(compareInspectionFindings(finding("confirmed", "error"), finding("confirmed", "error")), 0);
  });
});
