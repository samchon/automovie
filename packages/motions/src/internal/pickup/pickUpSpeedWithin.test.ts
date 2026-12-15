import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pickUpCurveSpeed } from "./pickUpCurveSpeed";
import { pickUpSpeedWithin } from "./pickUpSpeedWithin";

test("interval Horner proves a loose limit and defers unresolved interior peaks", (): void => {
  // At one half, ±4u(1-u) reaches ±1. The endpoints alone both give zero.
  for (const sign of [-1, 1]) {
    const rate: number[] = [0, 4 * sign, -4 * sign];
    assert.ok(pickUpSpeedWithin(rate, 1.1, false));
    assert.ok(!pickUpSpeedWithin(rate, 0.99, false));
    assert.ok(!pickUpSpeedWithin(rate, 1, false));
  }
  assert.ok(pickUpSpeedWithin([2, -2], Math.sqrt(2), true));
  assert.ok(!pickUpSpeedWithin([2, -2], Math.sqrt(2) - Number.EPSILON, true));
  // (x', y') = (1, 6u - 6u²), maximum norm sqrt(13)/2.
  const curve: IAutoMovieMotionHumanPreparedCurve = {
    degree: 3, times: [0, 1], width: 3,
    coefficients: [0, 1, 0, 0, 0, 0, 3, -2, 0, 0, 0, 0],
  };
  assert.ok(nclose(pickUpCurveSpeed(curve, 0, 1, 2), 2, 0));
  assert.ok(nclose(pickUpCurveSpeed(curve, 0, 1, 1.8), Math.sqrt(13) / 2, 1e-12));
});
