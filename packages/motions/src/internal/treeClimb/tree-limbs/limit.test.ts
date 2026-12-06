import type { IBranch } from "./IBranch";
import { limit } from "./limit";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

const BRANCH: IBranch = {
  index: 0,
  site: "low",
  root: { x: 0, y: 2, z: 0 },
  direction: { x: 1, y: 0, z: 0 },
  length: 2,
  radius: 0.06,
  load: 900,
  seat: { x: 0.3, y: 2.06, z: 0 },
};

test("bears the stated load half the branch out", () => {
  assert.equal(limit(BRANCH, 1), 900);
});

test("bears inversely to the lever arm", () => {
  assert.equal(limit(BRANCH, 2), 450);
  assert.equal(limit(BRANCH, 0.5), 1800);
});

test("caps the lever arm at the trunk face at 5 cm", () => {
  assert.equal(limit(BRANCH, 0), limit(BRANCH, 0.05));
  assert.equal(limit(BRANCH, 0.05), 18000);
});

test("keeps an unbounded branch unbounded", () => {
  assert.equal(limit({ ...BRANCH, load: Infinity }, 1.5), Infinity);
});
