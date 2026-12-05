import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { compareInspectionFindings } from "./compareInspectionFindings";

test("compareInspectionFindings orders two findings of one identity", (): void => {
  function finding(
    confidence: IAutoMovieInspectionDiagnostics.IFinding["confidence"],
    category: IAutoMovieInspectionDiagnostics.IFinding["category"],
    rank?: number,
  ): IAutoMovieInspectionDiagnostics.IFinding {
    return {
      check: "c",
      key: "k",
      code: "x",
      paths: [],
      category,
      confidence,
      message: "",
      witness: rank === undefined ? {} : { rank },
    };
  }
  assert.deepEqual(
    [
      [finding("confirmed", "warning"), finding("candidate", "error", 9)],
      [finding("candidate", "error", 9), finding("confirmed", "warning")],
      [finding("candidate", "error"), finding("candidate", "warning", 9)],
      [finding("confirmed", "error", 3), finding("confirmed", "error", 2)],
      [finding("confirmed", "error", 2), finding("confirmed", "error")],
      [finding("confirmed", "error", 2), finding("confirmed", "error", 2)],
    ].map(([current, previous]): number =>
      compareInspectionFindings(current!, previous!),
    ),
    [1, -1, 1, 1, 1, 0],
    "orders",
  );
});
