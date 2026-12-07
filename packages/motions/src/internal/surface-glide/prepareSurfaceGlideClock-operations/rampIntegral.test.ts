import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { rampIntegral } from "./rampIntegral";

describe("prepareSurfaceGlideClock-operations/rampIntegral", () => {
  test("matches the closed-form integral of the cubic Hermite speed ramp 3u^2 - 2u^3 on [0, u]", () => {
    // Integral_0^u (3t^2 - 2t^3) dt = u^3 - u^4 / 2 = u^3 (1 - u / 2).
    assert.equal(rampIntegral(0), 0);
    assert.ok(Math.abs(rampIntegral(0.5) - 3 / 32) < 1e-15);
    assert.ok(Math.abs(rampIntegral(1) - 0.5) < 1e-15);
    // Numerical derivative check at u = 0.4: 3*(0.16) - 2*(0.064) = 0.352.
    const h: number = 1e-6;
    const deriv: number = (rampIntegral(0.4 + h) - rampIntegral(0.4 - h)) / (2 * h);
    assert.ok(Math.abs(deriv - 0.352) < 1e-9);
  });
});
