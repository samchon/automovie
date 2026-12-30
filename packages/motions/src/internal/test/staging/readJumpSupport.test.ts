import assert from "node:assert/strict";
import { test } from "vitest";

import { jumpMargins } from "./readJumpSupport";

test("four point support distinguishes unloaded feet, tipping and slip", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const centre = { ...zero, y: 0.5 };
  const load = { ...zero, y: 200 };
  assert.deepEqual(jumpMargins(centre, zero, zero, 0.8), { lift: 0, shear: 0, across: 0, along: 0, yaw: 0 });
  assert.equal(jumpMargins(centre, load, { ...zero, z: 20 }, 0.8).across, 0);
  assert.equal(jumpMargins(centre, load, { ...zero, x: 51 }, 0.8).along, -1);
  assert.equal(jumpMargins(centre, { ...load, x: 161 }, zero, 0.8).shear, -1);
  assert.equal(jumpMargins(centre, { ...load, x: 40 }, zero, 0.8).across, 0);
  assert.equal(jumpMargins({ ...centre, x: 0.1 }, { ...load, x: 40 }, zero, 0.8).across, 20);
  assert.ok(jumpMargins(centre, load, { ...zero, y: 50 }, 0.8).yaw < 0);
});
