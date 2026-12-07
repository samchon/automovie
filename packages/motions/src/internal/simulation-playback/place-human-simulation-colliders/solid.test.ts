import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePhysicalMaterial,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { solid } from "./solid";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("place-human-simulation-colliders/solid", () => {
  test("wraps frames and shapes into a single-segment kinematic body with material stamped on every shape", () => {
    const material: IAutoMoviePhysicalMaterial = {
      id: "wood",
      friction: 0.4,
      restitution: 0.1,
      compliance: 0,
      damping: 0.05,
    };
    const shape: IAutoMoviePhysicalShape = {
      id: "top",
      kind: "sphere",
      material: "original",
      radius: 0.2,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    };
    const frames: readonly IAutoMovieRigidTransform[] = [
      { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      { position: { x: 1, y: 0, z: 0 }, rotation: IDENTITY },
    ];
    const body = solid("table", frames, [shape], material);

    assert.equal(body.id, "table");
    assert.deepEqual(body.mode, { kind: "kinematic" });
    assert.equal(body.profile.segments.length, 1);
    assert.equal(body.profile.segments[0]!.bone, "root");
    assert.equal(body.profile.segments[0]!.shapes[0]!.material, "wood");
    // Input shape is not mutated.
    assert.equal(shape.material, "original");
    assert.equal(body.targets.length, 2);
    assert.equal(body.targets[1]!.strength, 1);
    assert.deepEqual(body.targets[1]!.segments.root, frames[1]);
  });
});
