import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareFixedSeatHarmonic } from "./prepareFixedSeatHarmonic";

describe("prepareFixedSeatHarmonic", () => {
  it("recovers A + B cos t + C sin t from its values at the range's ends and middle", () => {
    for (const [half, A, B, C] of [
      [0.4, 3, -1.5, 0.25],
      [1.2, -0.5, 2, -3],
      [Math.PI / 2, 1, 1, 1],
    ] as const) {
      const f = (t: number): number => A + B * Math.cos(t) + C * Math.sin(t);
      const h = prepareFixedSeatHarmonic(half)(f(-half), f(0), f(half));
      assert.ok(Math.abs(h.constant - A) < 1e-12, String(half));
      assert.ok(Math.abs(h.cosine - B) < 1e-12, String(half));
      assert.ok(Math.abs(h.sine - C) < 1e-12, String(half));
    }
  });

  it("recovers a point's squared distance to a target as the point circles an axis", () => {
    // A unit circle in the XY plane about the origin, the target at (2, 1).
    const half = 0.9;
    const d2 = (t: number): number => (Math.cos(t) - 2) ** 2 + (Math.sin(t) - 1) ** 2;
    const h = prepareFixedSeatHarmonic(half)(d2(-half), d2(0), d2(half));
    // |p - q|^2 = 1 + 5 - 4 cos t - 2 sin t
    assert.ok(Math.abs(h.constant - 6) < 1e-12);
    assert.ok(Math.abs(h.cosine + 4) < 1e-12);
    assert.ok(Math.abs(h.sine + 2) < 1e-12);
  });
});
