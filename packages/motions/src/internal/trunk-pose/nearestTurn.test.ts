import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nearestTurn } from "./nearestTurn";

const TURN: number = 2 * Math.PI;

test("shifts the centre by whole turns to the turn nearest the interval's middle", () => {
  assert.ok(nclose(nearestTurn([TURN - 0.5, TURN + 0.5], 0.1), TURN + 0.1, 1e-12));
  assert.ok(nclose(nearestTurn([-TURN - 0.5, -TURN + 0.5], 0.1), -TURN + 0.1, 1e-12));
  assert.equal(nearestTurn([-1, 1], 0.25), 0.25);
});

test("clamps the shifted centre into the interval", () => {
  assert.equal(nearestTurn([0, 0.5], 1), 0.5);
  assert.equal(nearestTurn([0.5, 1], 0), 0.5);
});
