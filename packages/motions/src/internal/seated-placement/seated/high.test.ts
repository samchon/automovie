import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { high } from "./high";

describe("high", () => {
  // Popliteal height 0.08 + 0.42 - 0.07 = 0.43 m; the band tops out at 1.2.
  const body = { measure: { ankleHeight: 0.08, shank: 0.42, thighRadius: 0.07 } };
  const seat = (y: number) => ({ at: { x: 0, y, z: 0 } });

  test("calls a seat above 1.2 popliteal heights high and one at the band's top not", () => {
    assert.equal(high(body, seat(0.43 * 1.2 + 1e-6)), true);
    assert.equal(high(body, seat(0.43 * 1.2 - 1e-6)), false);
    assert.equal(high(body, seat(0.43)), false);
  });

  test("measures the seat from the floor under the feet", () => {
    // A bar stool 0.75 m up is high from the ground but not from a 0.3 m step.
    assert.equal(high(body, seat(0.75)), true);
    assert.equal(high(body, seat(0.75), 0.3), false);
  });
});
