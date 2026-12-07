import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanEffectorGoal } from "@automovie/interface";


import { sided } from "./sided";

const world = {
  type: "world" as const,
  transform: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};

describe("sided", () => {
  test("moves a hand goal to the other hand, its surface and target kept", () => {
    const effector = { type: "hand" as const, side: "left" as const, surface: "palm" as const };
    const goal: IAutoMovieMotionHumanEffectorGoal = { effector, target: world };
    const moved = sided(goal, "right");
    assert.deepEqual(moved.effector, { type: "hand", side: "right", surface: "palm" });
    assert.equal(moved.target, goal.target);
    assert.equal(effector.side, "left");
  });

  test("returns a goal of another effector as it is", () => {
    const goal: IAutoMovieMotionHumanEffectorGoal = {
      effector: { type: "foot", side: "left" },
      target: world,
    };
    assert.equal(sided(goal, "right"), goal);
  });
});
