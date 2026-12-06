import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readPrehensionAperture } from "./readPrehensionAperture";

describe("readPrehensionAperture", () => {
  // Smeets and Brenner 1999: peak aperture = 0.8 * width + intercept, the
  // intercept 25 mm unless a margin is given.
  test("scales the width by 0.8 and adds the 25 mm intercept", () => {
    assert.ok(Math.abs(readPrehensionAperture(0.05) - 0.065) < 1e-15);
    assert.ok(Math.abs(readPrehensionAperture(0) - 0.025) < 1e-15);
    // The widest graspable object, about 100 mm, peaks 5 mm above its width.
    assert.ok(Math.abs(readPrehensionAperture(0.1) - 0.105) < 1e-15);
  });

  test("replaces the intercept by a given margin", () => {
    assert.ok(Math.abs(readPrehensionAperture(0.05, 0.01) - 0.05) < 1e-15);
    assert.equal(readPrehensionAperture(0, 0), 0);
  });
});
