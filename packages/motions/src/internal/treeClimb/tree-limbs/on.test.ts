import type { IBranch } from "./IBranch";
import { on } from "./on";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

const BRANCH: IBranch = {
  index: 0,
  site: "low",
  root: { x: 0.2, y: 2, z: 0 },
  direction: { x: 0.6, y: 0, z: 0.8 },
  length: 1.5,
  radius: 0.1,
  load: 900,
  seat: { x: 0.3, y: 2.1, z: 0 },
};

test("reads the axis a distance out from the trunk face", () => {
  const p = on(BRANCH, 1, 0);
  assert.ok(Math.abs(p.x - 0.8) < 1e-12 && p.y === 2 && Math.abs(p.z - 0.8) < 1e-12);
});

test("lifts by the share of the radius", () => {
  assert.ok(Math.abs(on(BRANCH, 1, 1).y - 2.1) < 1e-12);
  assert.ok(Math.abs(on(BRANCH, 1, 0.5).y - 2.05) < 1e-12);
});

test("stops at the branch's tip", () => {
  assert.deepEqual(on(BRANCH, 4, 0), on(BRANCH, 1.5, 0));
});
