import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";

import { CATCH_LEFT_ARM } from "./CATCH_LEFT_ARM";

test("reads and writes only the left arm's goal", () => {
  const goal = { target: { x: 1, y: 0, z: 0 } } as unknown as IAutoMovieHumanLimbGoal;
  const kept = { target: { x: 0, y: 1, z: 0 } } as unknown as IAutoMovieHumanLimbGoal;
  assert.equal(CATCH_LEFT_ARM.read(undefined), undefined);
  assert.equal(CATCH_LEFT_ARM.read({ leftArm: goal }), goal);
  assert.equal(CATCH_LEFT_ARM.read({ rightArm: goal }), undefined);
  const limbs = { rightArm: kept };
  const written = CATCH_LEFT_ARM.write(limbs, goal);
  assert.deepEqual(written, { rightArm: kept, leftArm: goal });
  assert.deepEqual(limbs, { rightArm: kept });
});
