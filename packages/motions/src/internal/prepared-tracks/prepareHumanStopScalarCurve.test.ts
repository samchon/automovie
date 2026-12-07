import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareHumanStopScalarCurve } from "./prepareHumanStopScalarCurve";

test("keeps a descending stop span inside its exact authored values under shuffled reads", () => {
  const curve: IAutoMovieMotionHumanPreparedCurve = prepareHumanStopScalarCurve(
    { type: "stop", time: 2, value: 7 },
    { type: "stop", time: 4, value: -1 },
  );
  assert.deepEqual(curve.times, [2, 4]);
  assert.deepEqual(curve.stops, [7, -1]);
  const read: (time: number) => number = prepareReadPreparedScalar(curve);
  assert.deepEqual([5, 3, 1, 4, 2, 3].map(read), [-1, 3, 7, -1, 7, 3]);
  // The minimum-jerk share at a quarter of the span is 53/512.
  assert.ok(Math.abs(read(2.5) - (7 - 53 / 64)) < 1e-12);
  assert.ok(Math.abs(read(3.5) - (-1 + 53 / 64)) < 1e-12);
});
