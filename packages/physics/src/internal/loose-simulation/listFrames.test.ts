import assert from "node:assert/strict";
import { test } from "vitest";

import { listFrames } from "./listFrames";

test("a request for the first loose picture leaves the rest of the run unbuilt", (): void => {
  for (const end of [1, 2, 60 * 60 * 24]) {
    const frames = listFrames(0.0125, end);
    assert.deepEqual(frames.next(), { done: false, value: [0.0125, 1 / 60] });
    frames.return();
    assert.ok(frames.next().done);
  }
  const border: number = 1 / 60;
  const near: number = 2 ** -32;
  assert.deepEqual([...listFrames(-0.02, 0.02)], [
    [-0.02, -border], [-border, 0], [0, border], [border, 0.02],
  ]);
  assert.deepEqual([...listFrames(border - near, 2 * border + near)], [[border - near, 2 * border + near]]);
  const whole = [...listFrames(0, 1)];
  assert.equal(whole.length, 60);
  assert.deepEqual([...listFrames(0, 0.25), ...listFrames(0.25, 1)], whole);
});
