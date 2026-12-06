import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { mm } from "./mm";

describe("mm", () => {
  test("writes metres as whole millimetres", () => {
    assert.equal(mm(0.1234), "123");
    assert.equal(mm(1), "1000");
    assert.equal(mm(-0.004), "-4");
    assert.equal(mm(0.0006), "1");
  });
});
