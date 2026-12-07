import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanObstacle } from "@automovie/interface";

import { prepareFrame } from "./prepareFrame";

describe("place-human-simulation-colliders/prepareFrame", () => {
  test("returns the world origin identity transform when an obstacle has no motion", () => {
    const obstacle: IAutoMovieMotionHumanObstacle = {
      subject: "wall",
      footprint: [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 1, y: 0, z: 1 },
      ],
      bottom: 0,
      top: 2,
    };
    const at = prepareFrame(obstacle);
    assert.deepEqual(at(3.5), {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    });
  });

  test("places moving obstacles on the floor at their motion position and yaw degrees about +Y", () => {
    const obstacle: IAutoMovieMotionHumanObstacle = {
      subject: "cart",
      footprint: [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 1, y: 0, z: 1 },
      ],
      bottom: 0,
      top: 1,
      motion: (t: number) => ({ position: { x: 2 * t, y: 0, z: -t }, yaw: 90 * t }),
    };
    const at = prepareFrame(obstacle);
    const frame = at(1);
    assert.deepEqual(frame.position, { x: 2, y: 0, z: -1 });
    // +90 deg about +Y carries local +Z to world +X.
    const rotated = AutoMovieEngineQuaternion.rotateVector(frame.rotation, { x: 0, y: 0, z: 1 });
    assert.ok(Math.hypot(rotated.x - 1, rotated.y, rotated.z) < 1e-12);
  });
});
