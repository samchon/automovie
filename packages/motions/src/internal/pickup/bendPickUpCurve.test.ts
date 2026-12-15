import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { bendPickUpCurve } from "./bendPickUpCurve";

test("a temporary swivel correction preserves entry, closure, and reverse reads", () => {
  const curve: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "scalar",
    keys: [
      { type: "stop", time: 0, value: 0 },
      { type: "pass", time: 0.4, value: 0.8 },
      { type: "stop", time: 1, value: 1 },
    ],
  });
  const read = prepareReadPreparedScalar(curve);
  const moved = prepareReadPreparedScalar(bendPickUpCurve(curve, 0.25, 0.5, 0.75, [0.2]));
  for (const t of [0.5, 0.125, 1, 0.75, 0.375, 0, 0.25, 0.5, 0.625]) {
    const change: number = t === 0.5 ? 0.2 : t > 0.25 && t < 0.75 ? 0.1 : 0;
    assert.ok(nclose(moved(t) - read(t), change, 1e-10));
  }
  assert.equal(bendPickUpCurve(curve, 0, 0.5, 1, [0]), curve);
  const final = prepareReadPreparedScalar(bendPickUpCurve(curve, 0.5, 1, 1, [-0.1]));
  assert.ok(nclose(final(1), 0.9, 1e-10));
  assert.ok(nclose(final(2), 0.9, 1e-10));
});

test("an approach via point leaves the lifted wrist on the original path", () => {
  const curve: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "vector",
    keys: [
      { type: "stop", time: 0, value: { x: 0, y: 1, z: 0 } },
      { type: "stop", time: 1, value: { x: 0, y: 1, z: 1 } },
      { type: "stop", time: 2, value: { x: 0, y: 2, z: 1 } },
    ],
  });
  const read = prepareReadPreparedVector(curve);
  const moved = prepareReadPreparedVector(bendPickUpCurve(curve, 0, 0.5, 1, [0.06, 0, -0.02]));
  for (const t of [1.5, 0.5, 2, 1, 0, 0.5]) {
    assert.ok(nclose(moved(t).x - read(t).x, t === 0.5 ? 0.06 : 0, 1e-10));
    assert.ok(nclose(moved(t).y, read(t).y, 1e-10));
    assert.ok(nclose(moved(t).z - read(t).z, t === 0.5 ? -0.02 : 0, 1e-10));
  }
});

test("splitting a sixth-degree position keeps its analytic path on both sides", () => {
  const curve: IAutoMovieMotionHumanPreparedCurve = {
    times: [0, 1], width: 3, degree: 6,
    coefficients: [
      0, 0, 0, 0, 0, 0, 1,
      0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0,
    ],
  };
  const moved = prepareReadPreparedVector(bendPickUpCurve(curve, 0.25, 0.5, 0.75, [0, 0.1, 0]));
  for (const t of [0.875, 0.6, 0.125, 0.39, 1, 0.875]) {
    const cube: number = t * t * t;
    assert.ok(nclose(moved(t).x, cube * cube, 1e-12));
  }
  assert.ok(nclose(moved(0.5).y, 0.1, 1e-12));
});
