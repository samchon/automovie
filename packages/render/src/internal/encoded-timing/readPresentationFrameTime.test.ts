import assert from "node:assert/strict";
import { test } from "vitest";
import { readPresentationFrameTime } from "./readPresentationFrameTime";

test("samples the nominal frame time and clamps past the end", () => {
  assert.equal(readPresentationFrameTime(1, 0.1, 24), 1 / 24);
  assert.equal(readPresentationFrameTime(5, 0.1, 24), 0.1);
});
