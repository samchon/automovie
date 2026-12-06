import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { quaternion } from "./quaternion";

test("lists a quaternion's components x, y, z then w", () => {
  assert.deepEqual(quaternion({ x: 0.1, y: 0.2, z: 0.3, w: 0.9 }), [0.1, 0.2, 0.3, 0.9]);
});
