import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { walkLocomoteGroundScheduled } from "./walkLocomoteGroundScheduled";

test("ends the foot on its scheduled placement and toes", () => {
  const foot: IAutoMovieMotionHumanWalkFoot.IScheduled = {
    placement: { ankle: { x: 0.1, y: 0.08, z: 0.5 }, rotation: { x: 0, y: 0.6, z: 0, w: 0.8 } },
    toes: 12,
    swing: { u: 0.5, off: 0.2, on: 0.6 },
  };
  assert.deepEqual(walkLocomoteGroundScheduled(foot), {
    ankle: foot.placement.ankle,
    rotation: foot.placement.rotation,
    toes: 12,
  });
});
