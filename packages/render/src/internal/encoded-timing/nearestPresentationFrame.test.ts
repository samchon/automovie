import assert from "node:assert/strict";
import { test } from "vitest";

import { lastPresentationFrame } from "./lastPresentationFrame";
import { nearestPresentationFrame } from "./nearestPresentationFrame";

test("reserves the irregular closing frame for the exact end of the film", () => {
  // At 24 fps a 0.1 s film ends on frame 3, which lies 1/60 s after frame 2 (1/12 s).
  const last: number = lastPresentationFrame(0.1, 24);
  assert.deepEqual(
    [0.05, 0.09, 0.1, 5].map((seconds: number): number =>
      nearestPresentationFrame(seconds, 0.1, 24, last),
    ),
    [1, 2, 3, 3],
  );
});
