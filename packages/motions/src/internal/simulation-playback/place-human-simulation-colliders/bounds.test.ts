import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform } from "@automovie/interface";

import { bounds } from "./bounds";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("place-human-simulation-colliders/bounds", () => {
  test("computes world AABB bounds for every (shape, frame) pair in shape-major order", () => {
    const shapes: readonly IAutoMoviePhysicalShape[] = [
      {
        id: "s1",
        kind: "sphere",
        material: "skin",
        radius: 0.25,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      },
      {
        id: "s2",
        kind: "sphere",
        material: "skin",
        radius: 0.5,
        transform: { position: { x: 1, y: 0, z: 0 }, rotation: IDENTITY },
      },
    ];
    const frames: readonly IAutoMovieRigidTransform[] = [
      { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      { position: { x: 0, y: 2, z: 0 }, rotation: IDENTITY },
    ];
    const all = bounds(frames, shapes);
    assert.equal(all.length, 4);
    // Shape 0 at frame 0: [-0.25, 0.25]^3
    assert.ok(Math.abs(all[0]!.min.x + 0.25) < 1e-12 && Math.abs(all[0]!.max.x - 0.25) < 1e-12);
    // Shape 0 at frame 1: y in [1.75, 2.25]
    assert.ok(Math.abs(all[1]!.min.y - 1.75) < 1e-12 && Math.abs(all[1]!.max.y - 2.25) < 1e-12);
    // Shape 1 at frame 1: x in [0.5, 1.5], y in [1.5, 2.5]
    assert.ok(Math.abs(all[3]!.min.x - 0.5) < 1e-12 && Math.abs(all[3]!.max.y - 2.5) < 1e-12);
  });
});
