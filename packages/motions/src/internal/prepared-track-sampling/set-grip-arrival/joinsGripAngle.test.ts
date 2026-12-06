import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { joinsGripAngle } from "./joinsGripAngle";

describe("joinsGripAngle", () => {
  test("admits the tangent up to three secants and no further", () => {
    assert.equal(joinsGripAngle(1, 1, 3), true);
    assert.equal(joinsGripAngle(1, 1, 3.0001), false);
    assert.equal(joinsGripAngle(-0.5, 0.25, -6), true);
    assert.equal(joinsGripAngle(-0.5, 0.25, -6.0001), false);
  });

  test("refuses a tangent against the travel", () => {
    assert.equal(joinsGripAngle(1, 1, -0.1), false);
    assert.equal(joinsGripAngle(-1, 2, 0.1), false);
  });

  test("agrees with a sampled cubic that stops at its other end", () => {
    for (const travel of [0.7, -1.3])
      for (const span of [0.2, 1.5])
        for (const ratio of [-1, 0.5, 1, 2, 2.9, 3.1, 4, 8]) {
          const rate: number = ratio * travel / span;
          assert.equal(
            joinsGripAngle(travel, span, rate),
            monotone(travel, span, rate),
            `travel ${travel}, span ${span}, ratio ${ratio}`,
          );
        }
  });
});

/**
 * Sample the Hermite cubic from 0 to `travel` over `span` that leaves at
 * `rate` and stops at its far end, and test that it never turns back.
 */
function monotone(travel: number, span: number, rate: number): boolean {
  const leave: number = rate * span;
  for (let i = 0; i <= 1000; ++i) {
    const s: number = i / 1000;
    const slope: number =
      (3 * s * s - 4 * s + 1) * leave + (6 * s - 6 * s * s) * travel;
    if (slope * Math.sign(travel) < -1e-12) return false;
  }
  return true;
}
