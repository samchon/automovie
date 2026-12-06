import assert from "node:assert/strict";
import { test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPhaseProgress } from "./prepareHumanPhaseProgress";

test("eases from 0 at the span's start to 1 at its end by minimum jerk", () => {
  const progress: (value: number) => number = prepareHumanPhaseProgress({ from: 2, to: 10 });
  // At a quarter of the span, 10u^3 - 15u^4 + 6u^5 with u = 1/4.
  assert.equal(progress(4), 0.103515625);
  assert.equal(progress(6), 0.5);
  assert.equal(progress(2), 0);
  assert.equal(progress(10), 1);
});

test("holds 0 before the span and 1 beyond it", () => {
  const progress: (value: number) => number = prepareHumanPhaseProgress({ from: 2, to: 10 });
  assert.equal(progress(-5), 0);
  assert.equal(progress(30), 1);
});

test("runs a reversed span from its start downward", () => {
  const progress: (value: number) => number = prepareHumanPhaseProgress({ from: 10, to: 2 });
  assert.equal(progress(8), 0.103515625);
  assert.equal(progress(11), 0);
  assert.equal(progress(1), 1);
});

test("reads the share itself when linear", () => {
  const progress: (value: number) => number = prepareHumanPhaseProgress({
    from: 0,
    to: 4,
    shape: "linear",
  });
  assert.equal(progress(1), 0.25);
  assert.equal(progress(5), 1);
});

test("refuses a span whose ends are equal on `to`", () => {
  assert.throws(
    (): unknown => prepareHumanPhaseProgress({ from: 3, to: 3 }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "to",
  );
});
