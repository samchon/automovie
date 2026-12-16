import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePickUpLeftover } from "./preparePickUpLeftover";

test("lets a correction leave a crossing no deeper than the motion had or than the one it removes", () => {
  const read: number[] = [];
  // The motion crossed 0.8 degrees at 0.2 s and read clear elsewhere.
  const leftover: ReturnType<typeof preparePickUpLeftover> = preparePickUpLeftover((second: number): number => {
    read.push(second);
    return second === 0.2 ? 0.8 : 0;
  }, 0.5);
  // Where it read clear, a new crossing up to the removed obstruction's depth.
  assert.ok(leftover(0.1, 0.3) < 0);
  assert.equal(leftover(0.1, 0.5), 0);
  assert.ok(leftover(0.1, 0.6) > 0);
  // Where it crossed deeper, no deeper than it did.
  assert.equal(leftover(0.2, 0.8), 0);
  assert.ok(leftover(0.2, 0.81) > 0);
  // Each second's reading before the correction is taken once.
  assert.deepEqual(read, [0.1, 0.2]);
});
