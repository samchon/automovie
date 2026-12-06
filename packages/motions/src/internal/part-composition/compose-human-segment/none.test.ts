import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { none } from "./none";

test("none", async (t) => {
  const goal: IAutoMovieHumanLimbGoal = {
    point: { x: 0, y: 1, z: 0 },
    bend: { x: 0, y: 1, z: 0.2 },
  };

  await t.test("finds no goal in an empty set", () => {
    assert.equal(none({}), true);
  });

  await t.test("finds a goal on any posture limb", () => {
    assert.equal(none({ leftArm: goal }), false);
    assert.equal(none({ rightLeg: goal }), false);
  });
});
