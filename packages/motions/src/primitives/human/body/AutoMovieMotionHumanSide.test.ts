import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanSide } from "../../../index";

test("other swaps a side with its opposite and is an involution", (): void => {
  assert.equal(AutoMovieMotionHumanSide.other("left"), "right");
  assert.equal(AutoMovieMotionHumanSide.other("right"), "left");
  for (const side of ["left", "right"] as const)
    assert.equal(AutoMovieMotionHumanSide.other(AutoMovieMotionHumanSide.other(side)), side);
});

test("sign gives +1 left and -1 right on the lateral axis deterministically", (): void => {
  assert.equal(AutoMovieMotionHumanSide.sign("left"), 1);
  assert.equal(AutoMovieMotionHumanSide.sign("right"), -1);
  for (const side of ["left", "right"] as const) {
    assert.equal(AutoMovieMotionHumanSide.sign(side), AutoMovieMotionHumanSide.sign(side));
    assert.equal(
      AutoMovieMotionHumanSide.sign(side),
      -AutoMovieMotionHumanSide.sign(AutoMovieMotionHumanSide.other(side)),
    );
  }
});
