import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";

import { CATCH_RIGHT_ARM } from "./CATCH_RIGHT_ARM";

test("reads and writes only the right arm's goal", () => {
  const goal = { target: { x: 1, y: 0, z: 0 } } as unknown as IAutoMovieHumanLimbGoal;
  const kept = { target: { x: 0, y: 1, z: 0 } } as unknown as IAutoMovieHumanLimbGoal;
  assert.equal(CATCH_RIGHT_ARM.read(undefined), undefined);
  assert.equal(CATCH_RIGHT_ARM.read({ rightArm: goal }), goal);
  assert.equal(CATCH_RIGHT_ARM.read({ leftArm: goal }), undefined);
  const limbs = { leftArm: kept };
  const written = CATCH_RIGHT_ARM.write(limbs, goal);
  assert.deepEqual(written, { leftArm: kept, rightArm: goal });
  assert.deepEqual(limbs, { leftArm: kept });
});
