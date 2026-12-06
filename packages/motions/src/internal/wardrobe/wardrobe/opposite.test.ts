import {
  assert,
  describe,
  test,
} from "../../../../../../tooling/test-runner/src/support/unit";
import { opposite } from "./opposite";

describe("opposite", () => {
  test("names the other side, and twice returns the side itself", () => {
    assert.equal(opposite("left"), "right");
    assert.equal(opposite("right"), "left");
    for (const side of ["left", "right"] as const)
      assert.equal(opposite(opposite(side)), side);
  });
});
