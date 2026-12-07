import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { moved } from "./moved";

describe("moved", () => {
  test("carries a goal's point and bend by one step and keeps the rest", () => {
    const goal: IAutoMovieHumanLimbGoal = {
      point: { x: 0.25, y: 1, z: 0.5 },
      bend: { x: 1, y: 0, z: 0 },
      reach: "exact",
      planted: true,
    };
    assert.deepEqual(moved(goal, { x: 0.5, y: -0.25, z: 1 }), {
      point: { x: 0.75, y: 0.75, z: 1.5 },
      bend: { x: 1.5, y: -0.25, z: 1 },
      reach: "exact",
      planted: true,
    });
  });

  test("leaves a goal in place by a zero step", () => {
    const goal: IAutoMovieHumanLimbGoal = {
      point: { x: 0.25, y: 1, z: 0.5 },
      bend: { x: 1, y: 0, z: 0 },
    };
    assert.deepEqual(moved(goal, { x: 0, y: 0, z: 0 }), goal);
  });
});
