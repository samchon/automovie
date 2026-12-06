import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { assert, describe, it } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareLimb } from "./prepareLimb";

const goal = (x: number): IAutoMovieHumanLimbGoal =>
  ({ point: { x, y: 0, z: 0 }, bend: { x: 0, y: x, z: 0 } }) as IAutoMovieHumanLimbGoal;

describe("prepareLimb", () => {
  it("moves the point and the bend of a goal both postures set", () => {
    const limb = prepareLimb(goal(0), goal(4))(0.25)!;
    assert.deepEqual(limb.point, { x: 1, y: 0, z: 0 });
    assert.deepEqual(limb.bend, { x: 0, y: 1, z: 0 });
  });

  it("keeps the goal only one posture sets", () => {
    const a = goal(2);
    assert.equal(prepareLimb(a, undefined)(0.6), a);
    assert.equal(prepareLimb(undefined, a)(0.6), a);
  });
});
