import { assert, test } from "../../../../../tooling/test-runner/src/support/unit.ts";
import { messageOfInspectorError } from "./messageOfInspectorError";

test("formats Error messages and non-Error causes", (): void => {
  assert.equal(messageOfInspectorError(new Error("boom")), "boom");
  assert.equal(messageOfInspectorError("late"), "late");
  assert.equal(messageOfInspectorError(7), "7");
});
