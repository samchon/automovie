import type {
  IAutoMovieBody,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { rebound } from "./rebound";

describe("rebound", () => {
  test("refuses a rebound whose restitution is missing or outside [0, 1]", () => {
    for (const restitution of [undefined, Infinity, -0.1, 1.1])
      assert.throws(
        () => read({ ...MATERIAL, restitution }),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.axis === "restitution" &&
          error.reason.includes("sphere"),
      );
  });

  test("bounces with the kinetic friction, else the static one", () => {
    for (const [kinetic, expected] of [
      [0.1, 0.1],
      [undefined, 0.4],
    ] as const)
      assert.deepEqual(
        read({ ...MATERIAL, kineticFriction: kinetic, restitution: 0.6 }),
        { kind: "bounce", restitution: 0.6, friction: expected },
      );
  });

  test("carries the declared rolling resistance into a bounce at the measured radius", () => {
    assert.deepEqual(
      read({ ...MATERIAL, restitution: 0.6, contact: { rolling: 0.02 } }),
      {
        kind: "bounce",
        restitution: 0.6,
        friction: 0.1,
        roll: { radius: 0.1, resistance: 0.02 },
      },
    );
  });

  test("rolls on the ground by its declared resistance when it has no restitution", () => {
    assert.deepEqual(read({ ...MATERIAL, contact: { rolling: 0.02 } }), {
      kind: "roll",
      resistance: 0.02,
    });
  });

  test("passes through a person at its declared speed loss", () => {
    assert.deepEqual(
      read({ ...MATERIAL, contact: { passLoss: 0.3 } }, 0.1, "person"),
      { kind: "pass", loss: 0.3 },
    );
  });

  test("stays where it struck after a dissipative contact or without friction or a radius", () => {
    assert.equal(read({ ...MATERIAL, restitution: 0 }), undefined);
    assert.equal(read({ mass: 1, centerOfMass: null }), undefined);
    assert.equal(
      rebound(PROP, { ...MATERIAL, restitution: 0.6 }, undefined, undefined, {
        kind: "ground",
      }),
      undefined,
    );
  });
});

const MATERIAL: IAutoMovieBody = {
  mass: 1,
  centerOfMass: null,
  friction: 0.4,
  kineticFriction: 0.1,
};

const PROP: IAutoMovieMotionHumanProp = {
  subject: "sphere",
  frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  points: {},
};

function read(
  body: IAutoMovieBody,
  size: number | undefined = 0.1,
  kind: "ground" | "person" = "ground",
): ReturnType<typeof rebound> {
  return rebound(
    PROP,
    body,
    body.contact ?? undefined,
    size,
    kind === "ground"
      ? { kind: "ground" }
      : { kind: "person", subject: "keeper", bone: "chest" },
  );
}
