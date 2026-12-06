import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IPrepareHumanKnotTrajectorySpan } from "./IPrepareHumanKnotTrajectorySpan";
import type { IHumanQuinticSegmentState } from "./quintic/IHumanQuinticSegmentState";
import { prepareHumanKnotTrajectoryFixed } from "./prepareHumanKnotTrajectoryFixed";

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  for (const [axis, value] of expected.entries())
    assert.ok(Math.abs(actual[axis]! - value) <= 1e-9, `${actual} against ${expected}`);
}

const TIMES: readonly number[] = [0.5, 1, 2];
const POSITIONS: readonly (readonly number[])[] = [
  [0, 1],
  [0.3, 1.4],
  [1, 1],
];

test("starts at the first second with one quintic per interval", () => {
  const span: IPrepareHumanKnotTrajectorySpan = prepareHumanKnotTrajectoryFixed(TIMES, POSITIONS);
  assert.equal(span.start, 0.5);
  assert.equal(span.quintics?.length, 2);
});

test("passes through each position at its own second", () => {
  const span: IPrepareHumanKnotTrajectorySpan = prepareHumanKnotTrajectoryFixed(TIMES, POSITIONS);
  for (const [index, t] of TIMES.entries()) {
    near(span.position(t), POSITIONS[index]!);
    near(span.state(t).position, POSITIONS[index]!);
  }
});

test("reads the state's position as the position at every second", () => {
  const span: IPrepareHumanKnotTrajectorySpan = prepareHumanKnotTrajectoryFixed(TIMES, POSITIONS);
  for (const t of [0.6, 0.9, 1.3, 1.8]) {
    const state: IHumanQuinticSegmentState = span.state(t);
    near(state.position, span.position(t));
    assert.equal(state.velocity.length, 2);
  }
});
