import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanAuthoring } from "../../../../index";

test("over records the supplied earlier slots on a fresh input declaration", (): void => {
  const input = {
    type: "input" as const,
    operation: "poseKeys" as const,
    index: 2,
    stopOnRefusal: true as const,
    over: [9] as const,
  };
  const layered = AutoMovieMotionHumanAuthoring.over(input, [0, 1]);
  assert.notEqual(layered, input);
  assert.deepEqual(layered.over, [0, 1]);
  assert.equal(layered.type, "input");
  assert.equal(layered.operation, "poseKeys");
  assert.equal(layered.index, 2);
  assert.equal(layered.stopOnRefusal, true);
  assert.deepEqual(input.over, [9]);
  assert.deepEqual(AutoMovieMotionHumanAuthoring.over(input, []).over, []);
});
