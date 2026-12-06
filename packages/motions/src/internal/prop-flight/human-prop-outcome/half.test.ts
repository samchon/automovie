import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { half } from "./half";

describe("half", () => {
  test("reads a round shape's radius and a box's least half extent", () => {
    assert.equal(
      half({ id: "s", kind: "sphere", radius: 0.11, material: "m", transform: FRAME }),
      0.11,
    );
    assert.equal(
      half({
        id: "c",
        kind: "capsule",
        radius: 0.03,
        halfLength: 0.4,
        material: "m",
        transform: FRAME,
      }),
      0.03,
    );
    assert.equal(
      half({
        id: "b",
        kind: "box",
        halfExtents: { x: 0.2, y: 0.07, z: 0.1 },
        material: "m",
        transform: FRAME,
      }),
      0.07,
    );
  });
});

const FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
