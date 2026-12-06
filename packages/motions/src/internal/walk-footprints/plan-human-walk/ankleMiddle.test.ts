import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { ankleMiddle } from "./ankleMiddle";

test("reads the ankles' middle on the ground", () => {
  assert.deepEqual(ankleMiddle({ x: -0.1, y: 0.08, z: 0.3 }, { x: 0.1, y: 0.12, z: -0.1 }), {
    x: 0,
    y: 0,
    z: 0.1,
  });
});
