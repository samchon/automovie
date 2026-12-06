import type { IAutoMovieMotionFrameTarget, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { isFixedWorldFrameTarget } from "./isFixedWorldFrameTarget";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 1, y: 0, z: 2 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const WORLD: IAutoMovieMotionFrameTarget = { type: "world", transform: STILL };
const ROOT: IAutoMovieMotionFrameTarget = { type: "root" };

test("reads a world target as fixed and a performer's root as moving", () => {
  assert.equal(isFixedWorldFrameTarget(WORLD), true);
  assert.equal(isFixedWorldFrameTarget(ROOT), false);
});

test("reads a derived target as fixed only when everything it derives from is", () => {
  assert.equal(isFixedWorldFrameTarget({ type: "offset", of: WORLD, transform: STILL }), true);
  assert.equal(isFixedWorldFrameTarget({ type: "offset", of: ROOT, transform: STILL }), false);
  assert.equal(isFixedWorldFrameTarget({ type: "mirror", of: WORLD, plane: WORLD }), true);
  assert.equal(isFixedWorldFrameTarget({ type: "mirror", of: WORLD, plane: ROOT }), false);
  assert.equal(isFixedWorldFrameTarget({ type: "mirror", of: ROOT, plane: WORLD }), false);
  // Nesting carries the rule through.
  assert.equal(
    isFixedWorldFrameTarget({
      type: "offset",
      of: { type: "mirror", of: WORLD, plane: { type: "offset", of: ROOT, transform: STILL } },
      transform: STILL,
    }),
    false,
  );
});
