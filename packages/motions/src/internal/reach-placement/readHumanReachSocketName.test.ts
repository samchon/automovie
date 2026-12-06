import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanReachSocketName } from "./readHumanReachSocketName";

describe("readHumanReachSocketName", () => {
  test("names a sole point's socket by its side", () => {
    assert.equal(readHumanReachSocketName("ball", "left"), "ballLeft");
    assert.equal(readHumanReachSocketName("heel", "right"), "heelRight");
  });
});
