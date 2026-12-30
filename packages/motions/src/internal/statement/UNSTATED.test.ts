import assert from "node:assert/strict";
import { test } from "vitest";

import { AUTO_MOVIE_MOTION_UNSTATED } from "../../primitives/act/AUTO_MOVIE_MOTION_UNSTATED";
import { UNSTATED } from "./UNSTATED";

test("the empty stance asks for nothing", (): void => {
  assert.deepEqual(AUTO_MOVIE_MOTION_UNSTATED, UNSTATED);
  const { root, ...lists } = AUTO_MOVIE_MOTION_UNSTATED;
  assert.equal(root, null);
  assert.deepEqual(lists, { bearings: [], balanced: [], named: [], joints: [], free: [] });
});
