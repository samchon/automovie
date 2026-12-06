import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { range } from "./range";

describe("range", () => {
  test("reads an interval's ends as the range", () => {
    assert.deepEqual(range({ min: -30, max: 150 }), { minimum: -30, maximum: 150 });
  });

  test("locks a missing axis at zero degrees", () => {
    assert.deepEqual(range(null), { minimum: 0, maximum: 0 });
  });
});
