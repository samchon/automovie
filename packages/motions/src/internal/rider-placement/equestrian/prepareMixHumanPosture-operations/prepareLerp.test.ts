import { assert, describe, it } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareLerp } from "./prepareLerp";

describe("prepareLerp", () => {
  it("returns each end at weights 0 and 1 and the midpoint at one half", () => {
    const lerp = prepareLerp(2, 10);
    assert.equal(lerp(0), 2);
    assert.equal(lerp(1), 10);
    assert.equal(lerp(0.5), 6);
  });

  it("extrapolates linearly outside the unit weight", () => {
    const lerp = prepareLerp(-1, 1);
    assert.equal(lerp(2), 3);
    assert.equal(lerp(-1), -3);
  });
});
