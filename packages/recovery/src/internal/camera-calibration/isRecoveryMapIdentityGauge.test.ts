import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

import { isRecoveryMapIdentityGauge } from "./isRecoveryMapIdentityGauge";

test("recognizes the fixed first-camera gauge at exact rotation and translation boundaries", (): void => {
  const identity: IAutoMovieRecoveryMapPose = {
    rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    translation: [0, 0, 0],
  };
  assert.equal(isRecoveryMapIdentityGauge(identity), true);
  assert.equal(isRecoveryMapIdentityGauge({
    ...identity,
    rotation: [1, 0, 0, 0, 1 + Number.EPSILON, 0, 0, 0, 1],
  }), false);
  assert.equal(isRecoveryMapIdentityGauge({
    ...identity,
    translation: [0, 0, Number.MIN_VALUE],
  }), false);
});
