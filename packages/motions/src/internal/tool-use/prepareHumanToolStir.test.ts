import assert from "node:assert/strict";
import { test } from "node:test";

import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanToolStir } from "./prepareHumanToolStir";

const ROTATION: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const INPUT: Parameters<typeof prepareHumanToolStir>[0] = {
  subject: "vessel",
  inside: {
    frame: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: ROTATION,
      scale: { x: 1, y: 1, z: 1 },
    },
    width: 1,
  },
  rim: {
    frame: {
      translation: { x: 0, y: 0.5, z: 0 },
      rotation: ROTATION,
      scale: { x: 1, y: 1, z: 1 },
    },
  },
  frame: { position: { x: 1, y: 1.5, z: 2 }, rotation: ROTATION },
  forward: { x: 0, y: 0, z: 1 },
  length: 0.28125,
  forearm: 0.375,
};

test("stir depth is halfway to the rim and radius respects the smaller bound", () => {
  assert.deepEqual(prepareHumanToolStir(INPUT), {
    on: { x: 1, y: 1.75, z: 1.875 },
    radius: 0.125,
  });
  assert.deepEqual(
    prepareHumanToolStir({ ...INPUT, inside: { ...INPUT.inside, width: 0.25 } }),
    {
      on: { x: 1, y: 1.75, z: 1.9375 },
      radius: 0.0625,
    },
  );
});

test("stir refuses a missing working width and a spoon that only reaches its depth", () => {
  assert.throws(
    () => prepareHumanToolStir({
      ...INPUT,
      inside: { ...INPUT.inside, width: 0 },
    }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "affordance" &&
      error.axis === "on",
  );
  assert.throws(
    () => prepareHumanToolStir({ ...INPUT, length: 0.25 }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "reach" &&
      error.axis === "prop",
  );
});
