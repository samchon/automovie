import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanSettleCoordinates } from "./prepareHumanSettleCoordinates";

test("lists a point's coordinates x, y then z", () => {
  assert.deepEqual(prepareHumanSettleCoordinates({ x: -1, y: 0.5, z: 2 }), [-1, 0.5, 2]);
});
