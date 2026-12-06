import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { unwrap } from "./unwrap";

test("reads an angle as its turn nearest the reference", () => {
  assert.equal(unwrap(10, 350), 370);
  assert.equal(unwrap(-170, 170), 190);
  assert.equal(unwrap(30, 20), 30);
  assert.equal(unwrap(725, 0), 5);
});
