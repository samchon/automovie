import assert from "node:assert/strict";
import { test } from "vitest";
import { nearestPresentationFrame } from "./nearestPresentationFrame";

test("selects the nearest regular frame until the actual endpoint", () => {
  const samples = [[0.05, 1], [0.09, 2], [0.0999, 2], [0.1, 3], [5, 3]] as const;
  for (const [seconds, frame] of samples)
    assert.equal(nearestPresentationFrame(seconds, 0.1, 24, 3), frame);
});
