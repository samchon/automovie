import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareDown } from "./prepareDown";

describe("prepareDown", () => {
  test("returns the start velocity that falls the height after t under g", () => {
    const g: number = 9.81;
    const height: number = -1.2;
    const t: number = 0.4;
    const v: number = prepareDown(height, g)(t);
    // y(t) = v t − g t² / 2 reaches the height.
    assert.ok(Math.abs(v * t - 0.5 * g * t * t - height) < 1e-12);
  });

  test("needs no velocity when gravity alone falls the height", () => {
    // Falling 4.905 m under g = 9.81 takes exactly one second.
    assert.equal(prepareDown(-4.905, 9.81)(1), 0);
  });
});
