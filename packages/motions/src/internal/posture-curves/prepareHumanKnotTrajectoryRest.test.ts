import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanQuinticSegmentState } from "./quintic/IHumanQuinticSegmentState";
import { prepareHumanKnotTrajectoryRest } from "./prepareHumanKnotTrajectoryRest";

test("rests at the position with every derivative zero", () => {
  const rest: ReturnType<typeof prepareHumanKnotTrajectoryRest> = prepareHumanKnotTrajectoryRest([1, 2], [0, 0]);
  assert.deepEqual(rest.position(), [1, 2]);
  const state: IHumanQuinticSegmentState = rest.state();
  assert.deepEqual(state, { position: [1, 2], velocity: [0, 0], acceleration: [0, 0], jerk: [0, 0] });
});

test("hands out fresh arrays on every read", () => {
  const position: number[] = [1, 2];
  const rest: ReturnType<typeof prepareHumanKnotTrajectoryRest> = prepareHumanKnotTrajectoryRest(position, [0, 0]);
  rest.position()[0] = 9;
  const state: IHumanQuinticSegmentState = rest.state();
  state.velocity[0] = 9;
  assert.deepEqual(rest.position(), [1, 2]);
  assert.deepEqual(rest.state().velocity, [0, 0]);
  assert.notEqual(state.position, rest.state().position);
});
