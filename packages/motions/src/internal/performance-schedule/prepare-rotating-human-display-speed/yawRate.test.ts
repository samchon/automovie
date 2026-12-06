import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { yawRate } from "./yawRate";

const UPRIGHT: number[] = [0, 0, 0, 1];

function turning(degree: 1 | 3, yaw: number[], origins: number[] = UPRIGHT): IAutoMovieMotionHumanPreparedCurve {
  const stride: number = degree + 1;
  const zero: number[] = new Array(stride).fill(0);
  return { times: [0, 2], width: 4, degree, origins, coefficients: [...zero, 0, ...yaw, ...zero] };
}

test("reads a linear turn's rate when it stays within a quarter turn over the cell", () => {
  assert.equal(yawRate(turning(1, [-0.5]), { start: 0, end: 2 }), 0.5);
  // One radian a second over two seconds passes a quarter turn.
  assert.equal(yawRate(turning(1, [1]), { start: 0, end: 2 }), undefined);
});

test("bounds a cubic turn's rate from above by its derivative terms", () => {
  const rate: number = yawRate(turning(3, [0.25, 0, 0]), { start: 0, end: 2 })!;
  assert.ok(rate >= 0.25 && rate <= 0.25 * (1 + 1e-9), `rate ${rate}`);
  const curved: number = yawRate(turning(3, [0.1, 0.05, 0.01]), { start: 0, end: 2 })!;
  // |yaw'| <= 0.1 + 2 x 0.05 x 2 + 3 x 0.01 x 4 over the two-second cell.
  assert.ok(curved >= 0.1 + 0.2 + 0.12 - 1e-12, `rate ${curved}`);
});

test("certifies nothing for a tilted origin, a tilt or roll term, a still turn or a window past the cell", () => {
  assert.equal(yawRate(turning(1, [0.5], [0, 0.1, 0, 0.995]), { start: 0, end: 2 }), undefined);
  const tilted = turning(1, [0.5]);
  assert.equal(yawRate({ ...tilted, coefficients: tilted.coefficients.map((v, i) => (i === 1 ? 0.1 : v)) }, { start: 0, end: 2 }), undefined);
  assert.equal(yawRate(turning(1, [0]), { start: 0, end: 2 }), undefined);
  assert.equal(yawRate(turning(1, [0.5]), { start: 1, end: 3 }), undefined);
});
