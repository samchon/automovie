import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import { sameVector } from "./sameVector";

test("compares vectors component by component, exactly", () => {
  assert.equal(sameVector({ x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: 3 }), true);
  assert.equal(sameVector({ x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: 3 + 1e-15 }), false);
  assert.equal(sameVector({ x: 0, y: 2, z: 3 }, { x: 1, y: 2, z: 3 }), false);
  assert.equal(sameVector({ x: 1, y: 0, z: 3 }, { x: 1, y: 2, z: 3 }), false);
  assert.equal(sameVector({ x: 0, y: 0, z: 0 }, { x: -0, y: -0, z: -0 }), true);
});
