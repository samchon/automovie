import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { omitted } from "./omitted";

test("omitted", async (t) => {
  const a: IAutoMovieHumanLimbGoal = {
    point: { x: 0, y: 1, z: 0 },
    bend: { x: 0, y: 1, z: 0.2 },
  };
  const b: IAutoMovieHumanLimbGoal = {
    point: { x: 1, y: 0, z: 0 },
    bend: { x: 1, y: 0, z: 0.2 },
  };

  await t.test("drops the limbs the other set places and keeps the rest", () => {
    assert.deepEqual(omitted({ leftArm: a, rightArm: b }, { leftArm: b }), {
      rightArm: b,
    });
  });

  await t.test("keeps every goal against an empty set", () => {
    assert.deepEqual(omitted({ leftLeg: a }, {}), { leftLeg: a });
  });
});
