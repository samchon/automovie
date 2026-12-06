import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { meets } from "./meets";

describe("meets", () => {
  const reading = { slack: 0, travel: 0.4, needed: 0.5, uses: [] };

  test("meets once the needed second has come and the hand has room", () => {
    assert.equal(meets(reading, 0.5), true);
    assert.equal(meets(reading, 0.9), true);
  });

  test("misses before the needed second or without slack", () => {
    assert.equal(meets(reading, 0.4999), false);
    assert.equal(meets({ ...reading, slack: -1e-9 }, 0.9), false);
  });
});
