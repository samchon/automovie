import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieMotionHumanThrowObjectLaunch } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { preparePath } from "./preparePath";

describe("preparePath", () => {
  test("reads the drag-free path p + v t + g t^2 / 2 from the release", () => {
    const path = preparePath(LAUNCH);
    for (const t of [0, 0.25, 0.8, 1.5]) {
      const point = path(t);
      assert.ok(Math.abs(point.x - (0.2 + 0 * t)) <= 1e-12);
      assert.ok(Math.abs(point.y - (1.6 + 4 * t - (G * t * t) / 2)) <= 1e-12);
      assert.ok(Math.abs(point.z - (0.3 + 9 * t)) <= 1e-12);
    }
  });
});

const G: number = AutoMovieEngineGravity.STANDARD;
const LAUNCH: IAutoMovieMotionHumanThrowObjectLaunch.ILaunch = {
  time: 0.5,
  point: { x: 0.2, y: 1.6, z: 0.3 },
  velocity: { x: 0, y: 4, z: 9 },
  target: { x: 0.2, y: 0.9, z: 9.3 },
};
