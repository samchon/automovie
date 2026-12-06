import { assert, describe, it } from "../../../../../../../tooling/test-runner/src/support/unit";
import { angle } from "./angle";

describe("angle", () => {
  it("reads the inverse cosine of a unit dot product", () => {
    assert.equal(angle(1), 0);
    assert.equal(angle(0), Math.PI / 2);
    assert.equal(angle(-1), Math.PI);
    assert.ok(Math.abs(angle(0.5) - Math.PI / 3) < 1e-15);
  });

  it("clamps a dot product rounded past either end of the inverse cosine", () => {
    assert.equal(angle(1 + 1e-12), 0);
    assert.equal(angle(-1 - 1e-12), Math.PI);
  });
});
