import type { IAutoMovieMotionHumanContactWindow, IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { steps } from "./steps";

/** A two-second action placed at 1 s and shown from `entryTime` to 3 s. */
function segment(entryTime: number = 1): IAutoMovieMotionHumanSegment {
  return { offset: 1, entryTime, end: 3, motion: { end: 2 } } as unknown as IAutoMovieMotionHumanSegment;
}

/** A contact window over a share of the action. */
function window(start: number, end: number): IAutoMovieMotionHumanContactWindow {
  return { start, end } as unknown as IAutoMovieMotionHumanContactWindow;
}

test("places a window's film seconds on the grid as its first step and the step after its last", () => {
  // The window spans 1.5 to 2.5 s; at 10 Hz from 0 s that is steps 15 to 24.
  assert.deepEqual(steps(segment(), window(0.25, 0.75), { start: 0, rate: 10, count: 40 }), [15, 25]);
});

test("clamps to the grid's first step and the step after its last", () => {
  // From 2 s the grid's three steps lie at 2.1, 2.2 and 2.3 s.
  assert.deepEqual(steps(segment(), window(0.25, 0.75), { start: 2, rate: 10, count: 3 }), [1, 4]);
});

test("starts no earlier than the shown entry of the action", () => {
  assert.deepEqual(steps(segment(2), window(0.25, 0.75), { start: 0, rate: 10, count: 40 }), [20, 25]);
});

test("meets itself when the window holds at no step", () => {
  // 1.52 to 1.58 s lies between the steps at 1.5 and 1.6 s.
  assert.deepEqual(steps(segment(), window(0.26, 0.29), { start: 0, rate: 10, count: 40 }), [16, 16]);
});
