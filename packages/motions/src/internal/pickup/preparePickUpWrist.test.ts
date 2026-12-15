import { nclose, qclose } from "@automovie/config";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieMotionHumanPreparedCurve, IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareReadPreparedRotation } from "../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { preparePickUpWrist } from "./preparePickUpWrist";

test("a world wrist correction stays in one rotation chart and preserves the grip", () => {
  const turn = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const rotation: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "rotation",
    keys: [
      { type: "stop", time: 0, value: turn(10) },
      { type: "stop", time: 1, value: turn(40) },
      { type: "stop", time: 2, value: turn(70) },
    ],
  });
  const delta = { x: 0, y: Math.PI / 6, z: 0 };
  const fit = preparePickUpWrist({ rotation }, 0, 0.5, 2);
  const shown = prepareReadPreparedRotation(fit.bend(delta).rotation);
  const original = prepareReadPreparedRotation(rotation);
  const goal: IAutoMovieQuaternion | undefined = fit.goal(delta).rotation;
  assert.ok(goal && qclose(goal, turn(55), 1e-10));
  for (const t of [1.5, 0.5, 2, 1, 0, 0.5])
    assert.ok(qclose(shown(t), t === 0.5 ? turn(55) : original(t), 1e-10));
  const boundary = preparePickUpWrist({ rotation }, 0, 1, 2);
  const fixed: ReturnType<typeof preparePickUpWrist> =
    preparePickUpWrist({ rotation }, 0, 0.5, 2, true);
  const first: IAutoMovieMotionHumanPreparedCurve = fixed.bend(delta).rotation;
  const next: IAutoMovieMotionHumanPreparedCurve =
    fixed.bend({ x: 0, y: -Math.PI / 6, z: 0 }).rotation;
  assert.notEqual(first.origins, next.origins);
  assert.ok(qclose(prepareReadPreparedRotation(first)(0.5), turn(55), 1e-10));
  assert.ok(qclose(prepareReadPreparedRotation(next)(0.5), turn(-5), 1e-10));
  assert.ok(!boundary.free);
  assert.equal(boundary.bend(delta).rotation, rotation);
});

test("a clinical hand bends in degrees with a stationary world target", () => {
  const rotation: IAutoMovieMotionHumanPreparedCurve = {
    width: 4, degree: 0, times: [0], origins: [0, 0, 0, 1], coefficients: [0, 0, 0],
  };
  const wrist: IAutoMovieMotionHumanPreparedCurve = {
    width: 3, degree: 0, times: [0], coefficients: [2, 3, 0],
  };
  assert.equal(preparePickUpWrist({ rotation }, 0, 0.5, 1)
    .bend({ x: 0, y: 0, z: 0 }).rotation, rotation);
  const changed = preparePickUpWrist({ rotation, wrist }, 0, 0.5, 1)
    .bend({ x: Math.PI / 12, y: -Math.PI / 18, z: 0 });
  const read = prepareReadPreparedVector(changed.wrist!);
  assert.equal(changed.rotation, rotation);
  assert.ok(nclose(read(0.5).x, 17, 1e-10));
  assert.ok(nclose(read(0.5).y, -7, 1e-10));
  assert.ok(nclose(read(1).x, 2, 1e-10));
});
