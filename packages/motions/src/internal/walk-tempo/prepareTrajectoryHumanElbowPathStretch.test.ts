import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareTrajectoryHumanElbowPathStretch } from "./prepareTrajectoryHumanElbowPathStretch";

/** Six knots, the plan's instants at the first and the last. */
const ENDS: readonly boolean[] = [true, false, false, false, false, true];

describe("prepareTrajectoryHumanElbowPathStretch", () => {
  test("spans the whole trajectory between the plan's instants while the goal is held", () => {
    const stretch = prepareTrajectoryHumanElbowPathStretch(ENDS, (): boolean => true);
    assert.deepEqual(stretch(3), { from: 0, to: 5 });
    assert.deepEqual(stretch(1), { from: 0, to: 5 });
  });

  test("stops at a plan instant on either side", () => {
    const stops: boolean[] = [true, false, true, false, true, false];
    const stretch = prepareTrajectoryHumanElbowPathStretch(stops, (): boolean => true);
    // From knot 3, back to the instant at 2 and on to the instant at 4.
    assert.deepEqual(stretch(3), { from: 2, to: 4 });
  });

  test("stops before a knot where the plan stops writing the goal", () => {
    const free: ReadonlySet<number> = new Set([1, 5]);
    const stretch = prepareTrajectoryHumanElbowPathStretch(
      ENDS,
      (index: number): boolean => !free.has(index),
    );
    assert.deepEqual(stretch(3), { from: 2, to: 4 });
  });

  test("keeps the knots on either side of the vanishing one at least", () => {
    const stretch = prepareTrajectoryHumanElbowPathStretch(ENDS, (): boolean => false);
    assert.deepEqual(stretch(3), { from: 2, to: 3 });
  });
});
