import assert from "node:assert/strict";
import { test } from "vitest";
import { messageOfInspectorError } from "./messageOfInspectorError";

test("formats Error messages and non-Error causes", (): void => {
  assert.equal(messageOfInspectorError(new Error("boom")), "boom");
  assert.equal(messageOfInspectorError("late"), "late");
  assert.equal(messageOfInspectorError(7), "7");
});
