import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pickUpCurveSpeed } from "./pickUpCurveSpeed";
import { preparePickUpExcursion } from "./preparePickUpExcursion";

const still: IAutoMovieMotionHumanPreparedCurve = {
  times: [0], degree: 0, width: 1, coefficients: [0],
};

test("the shorter outgoing flank bounds a repair, except at the terminal key", () => {
  const brief = preparePickUpExcursion(0, 1, 1.05);
  const terminal = preparePickUpExcursion(0, 1, 1);
  const degree: number = Math.PI / 180;
  assert.equal(brief.prepare("swivel", still)([degree]), undefined);
  assert.equal(brief.prepare("swivel", still)([-degree]), undefined);
  const held = terminal.prepare("swivel", still)([degree]);
  assert.ok(held);
  assert.ok(nclose(pickUpCurveSpeed(held, 0, 1), 1.875 * degree, 1e-12));
  assert.equal(terminal.prepare("swivel", still)([Math.PI]), undefined);
});

test("combined angular speed can exceed the limit even when the correction alone fits", () => {
  const turn = preparePickUpExcursion(0, 1, 1).prepare("swivel", {
    times: [0, 1], degree: 1, width: 1, coefficients: [0, 0.5],
  });
  // The original rate is 0.5 rad/s. The second trial brakes before the hold.
  assert.equal(turn([0.02]), undefined);
  assert.ok(turn([-0.02]));
});

test("a wrist repair respects the vector norm and the speed between knots", () => {
  // x = t, y = 3t² - 2t³. Speed peaks at (1, 1.5) halfway.
  const curve: IAutoMovieMotionHumanPreparedCurve = {
    times: [0, 1], degree: 3, width: 3,
    coefficients: [0, 1, 0, 0, 0, 0, 3, -2, 0, 0, 0, 0],
  };
  assert.ok(nclose(pickUpCurveSpeed(curve, 0, 1), Math.hypot(1, 1.5), 1e-12));
  assert.ok(nclose(pickUpCurveSpeed(curve, 0.75, 1), Math.hypot(1, 1.125), 1e-12));
  const move = preparePickUpExcursion(0, 1, 1).prepare("position", curve);
  assert.equal(move([0, 0.01, 0]), undefined);
  assert.ok(move([0, -0.01, 0]));
});
