import assert from "node:assert/strict";
import { test } from "vitest";
import { firstInspectorSecond } from "./firstInspectorSecond";

test("selects the first explicit second or the start of even sampling", (): void => {
  assert.equal(
    firstInspectorSecond({ sampling: { kind: "at", seconds: [4, 9] } }),
    4,
  );
  assert.equal(
    firstInspectorSecond({
      sampling: { kind: "even", from: 2.5, to: null, rate: 1 },
    }),
    2.5,
  );
});
