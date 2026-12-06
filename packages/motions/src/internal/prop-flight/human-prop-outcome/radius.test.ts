import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { radius } from "./radius";

describe("radius", () => {
  test("takes the least half thickness over the body's shapes", () => {
    assert.equal(
      radius({
        ...BARE,
        shapes: [
          { id: "s", kind: "sphere", radius: 0.11, material: "m", transform: FRAME },
          {
            id: "b",
            kind: "box",
            halfExtents: { x: 0.2, y: 0.07, z: 0.1 },
            material: "m",
            transform: FRAME,
          },
        ],
      }),
      0.07,
    );
  });

  test("measures none without a shape", () => {
    assert.equal(radius(BARE), undefined);
    assert.equal(radius({ ...BARE, shapes: [] }), undefined);
  });
});

const FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const BARE: IAutoMovieMotionHumanProp = { subject: "rock", frame: FRAME, points: {} };
