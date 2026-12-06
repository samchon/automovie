import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHandoverUprightAngle } from "./readHandoverUprightAngle";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const QUARTER_YAW = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
const QUARTER_ROLL = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

test("measures change in inclination and ignores a turn about world up", (): void => {
  assert.ok(readHandoverUprightAngle(IDENTITY, QUARTER_YAW) < 1e-5);
  assert.ok(
    Math.abs(readHandoverUprightAngle(IDENTITY, QUARTER_ROLL) - 90) < 1e-12,
  );
});

test("ranks incomplete orientations outside all finite inclinations", (): void => {
  assert.equal(readHandoverUprightAngle(undefined, QUARTER_YAW), Infinity);
  assert.equal(readHandoverUprightAngle(IDENTITY, undefined), Infinity);
});
