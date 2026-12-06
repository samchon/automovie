import { assert, describe, it } from "../../../../../../../tooling/test-runner/src/support/unit";
import { excursion } from "./excursion";

describe("excursion", () => {
  it("reads the larger end of a range in radians", () => {
    assert.equal(excursion({ min: -30, max: 90 }), (Math.PI / 180) * 90);
    assert.equal(excursion({ min: -120, max: 10 }), (Math.PI / 180) * 120);
  });

  it("caps the excursion at a half turn", () => {
    assert.equal(excursion({ min: -200, max: 10 }), Math.PI);
  });

  it("reads no excursion for an axis without a range", () => {
    assert.equal(excursion(null), 0);
  });
});
