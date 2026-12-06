import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareRest } from "./prepareRest";

describe("prepareRest", () => {
  test("carries an embedding prop its depth on along its velocity", () => {
    // |(3, 0, 4)| = 5 m/s, so 0.05 m adds (0.03, 0, 0.04) to the contact.
    const rest: IAutoMovieVector3 = prepareRest(ARROW)(
      GROUND,
      state({ x: 3, y: 0, z: 4 }),
    );
    for (const [axis, expected] of [
      ["x", 1.03],
      ["y", 1],
      ["z", 0.04],
    ] as const)
      assert.ok(Math.abs(rest[axis] - expected) <= 1e-12, axis);
  });

  test("rests at the contact when still, when it bounces, or without a body", () => {
    const still: IAutoMovieProjectileState = state({ x: 0, y: 0, z: 0 });
    const moving: IAutoMovieProjectileState = state({ x: 3, y: 0, z: 4 });
    assert.equal(prepareRest(ARROW)(GROUND, still).x, CONTACT.x);
    assert.equal(prepareRest(ARROW)(GROUND, still), CONTACT);
    assert.equal(prepareRest(BALL)(GROUND, moving), CONTACT);
    assert.equal(prepareRest(BARE)(GROUND, moving), CONTACT);
  });
});

const FRAME = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const ARROW: IAutoMovieMotionHumanProp = {
  subject: "arrow",
  frame: FRAME,
  points: {},
  body: { mass: 0.02, centerOfMass: null, contact: { embed: 0.05 } },
};
const BALL: IAutoMovieMotionHumanProp = {
  subject: "ball",
  frame: FRAME,
  points: {},
  body: { mass: 0.4, centerOfMass: null, friction: 0.5, restitution: 0.6 },
  shapes: [
    { id: "ball", kind: "sphere", radius: 0.1, material: "rubber", transform: FRAME },
  ],
};
const BARE: IAutoMovieMotionHumanProp = { subject: "rock", frame: FRAME, points: {} };
const GROUND: IAutoMovieMotionHumanPropFlight.IStruck = { kind: "ground" };
const CONTACT: IAutoMovieVector3 = { x: 1, y: 1, z: 0 };

function state(velocity: IAutoMovieVector3): IAutoMovieProjectileState {
  return { position: CONTACT, velocity };
}
