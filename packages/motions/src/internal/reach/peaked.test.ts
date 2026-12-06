import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { peaked } from "./peaked";

describe("peaked", () => {
  // A 6 m/s strike rising over 0.2 s and following through 0.15 m.
  const profile = peaked(6, 0.2, 0.15);

  test("rises from rest half the speed times the rise behind the contact", () => {
    assert.equal(profile.before, 0.2);
    assert.ok(Math.abs(profile.along(-0.2) + 0.6) < 1e-15);
    assert.ok(Math.abs(profile.along(-1) + 0.6) < 1e-15);
    assert.ok(Math.abs(profile.along(0)) < 1e-15);
  });

  test("follows through its distance over twice that distance over the speed", () => {
    assert.ok(Math.abs(profile.after - 0.05) < 1e-15);
    assert.ok(Math.abs(profile.along(profile.after) - 0.15) < 1e-15);
    assert.equal(profile.along(1), 0.15);
  });

  test("peaks at the strike's speed at the contact", () => {
    const h: number = 1e-7;
    const before: number = (profile.along(0) - profile.along(-h)) / h;
    const after: number = (profile.along(h) - profile.along(0)) / h;
    assert.ok(Math.abs(before - 6) < 1e-4, `${before}`);
    assert.ok(Math.abs(after - 6) < 1e-4, `${after}`);
  });
});
