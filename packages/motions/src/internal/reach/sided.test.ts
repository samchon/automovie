import type { IAutoMovieMotionHumanEffectorGoal } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { sided } from "./sided";

describe("sided", () => {
  test("moves a hand goal to the other hand, its surface and target kept", () => {
    const goal = {
      effector: { type: "hand", side: "left", surface: "palm" },
      target: { type: "world", transform: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    } as unknown as IAutoMovieMotionHumanEffectorGoal;
    const moved = sided(goal, "right");
    assert.deepEqual(moved.effector, { type: "hand", side: "right", surface: "palm" });
    assert.equal(moved.target, goal.target);
    assert.equal((goal.effector as { side: string }).side, "left");
  });

  test("returns a goal of another effector as it is", () => {
    const goal = { effector: { type: "foot", side: "left" } } as unknown as IAutoMovieMotionHumanEffectorGoal;
    assert.equal(sided(goal, "right"), goal);
  });
});
