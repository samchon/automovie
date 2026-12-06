import assert from "node:assert/strict";
import { test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { motionClockRepeat } from "./motionClockRepeat";

const SPAN = [
  { name: "open", duration: 0.25 },
  { name: "marker", duration: 0 },
  { name: "close", duration: 0.5 },
];

test("numbers each repetition's phases from 1, keeping a zero-length marker in each", () => {
  assert.deepEqual(motionClockRepeat(SPAN, 2), [
    { name: "open1", duration: 0.25 },
    { name: "marker1", duration: 0 },
    { name: "close1", duration: 0.5 },
    { name: "open2", duration: 0.25 },
    { name: "marker2", duration: 0 },
    { name: "close2", duration: 0.5 },
  ]);
  assert.deepEqual(motionClockRepeat([], 3), []);
});

test("refuses a count that is not a positive whole number on the count axis", () => {
  for (const count of [0, -1, 1.5])
    assert.throws(
      (): unknown => motionClockRepeat(SPAN, count),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === "count" &&
        error.value === count,
    );
});
