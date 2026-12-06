import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { ORIGIN } from "./ORIGIN";
import { prepareStillFrameTarget } from "./prepareStillFrameTarget";

const FIXED: IAutoMovieMotionFrameTarget.IEntity = { type: "world", transform: ORIGIN };

test("reads the fixed entity as its shape and at every second", () => {
  const reader = prepareStillFrameTarget(FIXED)();
  assert.equal(reader.fixed, FIXED);
  assert.equal(reader.shape, FIXED);
  for (const film of [0, 1.5, 100]) assert.equal(reader.at(film), FIXED);
});

test("hands every binding the same reader", () => {
  const stage = prepareStillFrameTarget(FIXED);
  assert.equal(stage(), stage());
});
