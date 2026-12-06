import { AutoMovieRenderInspectionRequest } from "@automovie/render";
import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

import { writeInspectorInspection } from "../internal/inspection/writeInspectorInspection";

/**
 * `writeInspectorInspection` writes an inspection as the text by which the
 * inspector tells two inspections apart.
 *
 * Scenarios:
 *
 * 1. The absent inspection is `[]`.
 * 2. A depth shade is `[["shade","depth"]]`, and two equal inspections write the
 *    same text.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the empty and depth key encodings and the equality case.
 * @evidence contracts/development/testing.md#behavioral-verification Builds typed inspections from a literal key list and compares the formatted strings.
 * @evidence contracts/development/testing.md#independent-expectations An empty key list produces an empty JSON array. A single shade-depth pair produces one literal two-item entry, and separately constructed equal inspections have the same entry.
 */
export function test_viewer_inspector_write_inspection(): void {
  function request(entries: [string, string][]): {
    inspection: ReturnType<
      typeof AutoMovieRenderInspectionRequest.parseRequest
    >;
  } {
    const values: Map<string, string> = new Map<string, string>(entries);
    return {
      inspection: AutoMovieRenderInspectionRequest.parseRequest(
        (key: string): string | undefined => values.get(key),
      ),
    };
  }
  TestValidator.equals("absent", writeInspectorInspection(request([])), "[]");
  TestValidator.equals(
    "shade",
    writeInspectorInspection(request([["shade", "depth"]])),
    '[["shade","depth"]]',
  );
  TestValidator.equals(
    "equal",
    writeInspectorInspection(request([["shade", "depth"]])),
    writeInspectorInspection(request([["shade", "depth"]])),
  );
}
