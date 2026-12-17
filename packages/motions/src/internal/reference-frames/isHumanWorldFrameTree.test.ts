import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { isHumanWorldFrameTree } from "./isHumanWorldFrameTree";

const world = {
  type: "world",
  transform: {
    position: { x: 1, y: 2, z: 3 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
} satisfies IAutoMovieMotionFrameTarget;
const lifted = {
  type: "offset",
  of: world,
  axes: "world",
  transform: {
    position: { x: 0, y: 1, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
} satisfies IAutoMovieMotionFrameTarget;
const root = { type: "root" } satisfies IAutoMovieMotionFrameTarget;

test("admits world-only composites and refuses a named leaf at any depth", (): void => {
  assert.equal(
    isHumanWorldFrameTree({ type: "mirror", of: lifted, plane: world }),
    true,
  );
  assert.equal(
    isHumanWorldFrameTree({
      type: "mirror",
      of: lifted,
      plane: { type: "site", entity: "door", site: "sill" },
    }),
    false,
  );
  assert.equal(
    isHumanWorldFrameTree({ type: "mirror", of: root, plane: world }),
    false,
  );
});

test("reads a kept placement through all three of its frames", (): void => {
  assert.equal(
    isHumanWorldFrameTree({ type: "kept", of: lifted, from: world, to: world }),
    true,
  );
  assert.equal(
    isHumanWorldFrameTree({ type: "kept", of: lifted, from: world, to: root }),
    false,
  );
});

test("classifies a world interpolation but refuses one using the live root axes", (): void => {
  assert.equal(
    isHumanWorldFrameTree({ type: "between", a: world, b: lifted, axes: "world" }),
    true,
  );
  assert.equal(
    isHumanWorldFrameTree({ type: "between", a: world, b: lifted, axes: "root" }),
    false,
  );
});
