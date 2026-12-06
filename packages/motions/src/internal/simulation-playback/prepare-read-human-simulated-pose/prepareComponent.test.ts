import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareComponent } from "./prepareComponent";

test("reads the quaternion component along each axis", () => {
  const q = { x: 0.1, y: 0.2, z: 0.3, w: 0.9 };
  assert.equal(prepareComponent("x")(q), 0.1);
  assert.equal(prepareComponent("y")(q), 0.2);
  assert.equal(prepareComponent("z")(q), 0.3);
});
