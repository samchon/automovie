import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareToPlan } from "./prepareToPlan";

/** Plan seconds at film seconds 0, 0.5, 1 and 1.5: a pause in the middle. */
const CLOCK: readonly number[] = [0, 0.4, 0.4, 1.2];

describe("prepareToPlan", () => {
  test("reads the clock at each of its film samples", () => {
    const toPlan = prepareToPlan(0.5, CLOCK);
    CLOCK.forEach((planned: number, i: number): void => assert.equal(toPlan(0.5 * i), planned));
  });

  test("interpolates linearly between samples and holds through a pause", () => {
    const toPlan = prepareToPlan(0.5, CLOCK);
    assert.ok(Math.abs(toPlan(0.25) - 0.2) <= 1e-15);
    assert.equal(toPlan(0.75), 0.4);
    assert.ok(Math.abs(toPlan(1.375) - 1) <= 1e-15);
  });

  test("holds the first and last plan seconds outside the clock", () => {
    const toPlan = prepareToPlan(0.5, CLOCK);
    assert.equal(toPlan(-1), 0);
    assert.equal(toPlan(9), 1.2);
  });
});
