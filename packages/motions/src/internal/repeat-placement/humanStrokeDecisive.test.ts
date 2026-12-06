import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanStrokeDecisive } from "./humanStrokeDecisive";

const clock = { bounds: [0, 1, 3], amplitudes: [1, 1], variations: [] };
const goal: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: { position: { x: 0, y: 1, z: 0.4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};

test("humanStrokeDecisive lands a pivot's strike at each cycle's end", () => {
  assert.deepEqual(humanStrokeDecisive({ type: "pivot", goal, about: "wrist", angle: 30 }, clock), [1, 3]);
});

test("humanStrokeDecisive takes every other stroke's turn at mid-cycle", () => {
  assert.deepEqual(humanStrokeDecisive({ type: "slide", goal, along: "line", travel: 0.1 }, clock), [0.5, 2]);
});
