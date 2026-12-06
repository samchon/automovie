import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { chooseHandoverUprightYaw } from "./chooseHandoverUprightYaw";

test("holds the declared ends and interpolates through the fitted wrist turn", (): void => {
  const fitted: number[] = [];
  const wrist = chooseHandoverUprightYaw(
    (time) => {
      fitted.push(time);
      return (turn) => Math.abs(turn - 30);
    },
    2,
    2.2,
    [15, -30],
  );

  assert.deepEqual(fitted, [2.1]);
  assert.equal(wrist(1), 15);
  assert.ok(Math.abs(wrist(2.05) - 22.5) < 1e-12);
  assert.ok(Math.abs(wrist(2.15)) < 1e-12);
  assert.equal(wrist(3), -30);
});

test("turns a carried prop only when reduced tip pays for the wrist change", (): void => {
  const wrist = (stayTip: number): number =>
    chooseHandoverUprightYaw(
      () => (turn) => (turn === 0 ? stayTip : turn === 15 ? 0 : 10),
      0,
      0.1,
      [0, undefined],
    )(0.1);

  assert.equal(wrist(1.49), 0);
  assert.equal(wrist(1.51), 15);
});
