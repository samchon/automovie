import type { IAutoMovieHumanLimbGoal, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { humanFrameTurn } from "../../reference-frames/humanFrameTurn";
import { footOf } from "./footOf";

const GOAL: IAutoMovieHumanLimbGoal = { point: { x: 0.1, y: 0.3, z: 0.4 }, bend: { x: 0, y: 0, z: 1 } };

test("places the foot at the goal's point turned with the posture", () => {
  assert.deepEqual(footOf(GOAL, 30), { ankle: GOAL.point, rotation: humanFrameTurn(30) });
});

test("keeps the goal's own rotation where it turns one", () => {
  const rotation: IAutoMovieQuaternion = { x: 0.1, y: 0, z: 0, w: Math.sqrt(0.99) };
  assert.deepEqual(footOf({ ...GOAL, rotation }, 30), { ankle: GOAL.point, rotation });
});
