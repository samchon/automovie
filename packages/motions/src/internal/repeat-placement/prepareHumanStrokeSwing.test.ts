import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanStrokeSwing } from "./prepareHumanStrokeSwing";

test("prepareHumanStrokeSwing rests at both ends and the turn and is symmetric about it", () => {
  const swing = prepareHumanStrokeSwing();
  assert.equal(swing(0), 0);
  assert.equal(swing(0.5), 1);
  assert.equal(swing(1), 0);
  for (const r of [0.1, 0.2, 0.35]) assert.ok(Math.abs(swing(r) - swing(1 - r)) < 1e-15);
});

test("prepareHumanStrokeSwing follows the minimum-jerk share over each half", () => {
  const swing = prepareHumanStrokeSwing();
  // Flash and Hogan 1985: s(u) = 10u^3 - 15u^4 + 6u^5.
  const s = (u: number): number => 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5;
  for (const r of [0.05, 0.125, 0.25, 0.4]) assert.ok(Math.abs(swing(r) - s(2 * r)) < 1e-12);
  assert.ok(Math.abs(swing(0.25) - 0.5) < 1e-12);
});
