import { prepareAngle } from "./prepareAngle";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

test("adds the arm's elevation to the pole's angle below the horizontal", () => {
  const angle = prepareAngle(1.4, 0.6, 4);
  // Level arm: grip 1.4 m up a 4 m pole, asin(0.35).
  assert.ok(Math.abs(angle(0) - Math.asin(0.35)) < 1e-12);
  // Raised arm: grip 2 m up, 30° below the horizontal, plus 90°.
  assert.ok(Math.abs(angle(Math.PI / 2) - (Math.PI / 2 + Math.PI / 6)) < 1e-12);
});

test("grows with the elevation", () => {
  const angle = prepareAngle(1.4, 0.6, 4);
  let last: number = -Infinity;
  for (let e = -Math.PI / 2; e <= Math.PI / 2; e += Math.PI / 16) {
    assert.ok(angle(e) > last);
    last = angle(e);
  }
});

test("saturates once the grip would sit beyond the pole's length", () => {
  assert.equal(prepareAngle(1.4, 0.6, 1)(Math.PI / 2), Math.PI);
});
