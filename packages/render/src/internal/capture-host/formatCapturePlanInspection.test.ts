import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { formatCapturePlanInspection } from "./formatCapturePlanInspection";
import { parseCapturePlanRequest } from "./parseCapturePlanRequest";

describe("formatCapturePlanInspection", () => {
  function format(query: string): [key: string, value: string][] {
    return formatCapturePlanInspection(
      parseCapturePlanRequest(new URLSearchParams(query)),
    );
  }

  test("is equal for requests that differ only in their passes", () => {
    for (const passes of ["", "shade=clay", "passes=depth,mask"])
      assert.deepEqual(format(`xray=1&${passes}`), [["xray", "1"]], passes);
  });

  test("keeps every other inspection key, in the grammar's order", () => {
    assert.deepEqual(format("label=hero&shade=mask&parts=hero&stroke=2"), [
      ["parts", "hero"],
      ["stroke", "2"],
      ["label", "hero"],
    ]);
  });
});
