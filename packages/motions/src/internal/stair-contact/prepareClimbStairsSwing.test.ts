import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../foot-support/HUMAN_FOOT_BEARING";
import { PREPARE_HUMAN_CLEARANCE_PATH_RADIUS } from "../pose-clearance/PREPARE_HUMAN_CLEARANCE_PATH_RADIUS";
import { prepareClimbStairsSwing } from "./prepareClimbStairsSwing";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareClimbStairsSwing", () => {
  const framed = {
    point: (p: IAutoMovieVector3): IAutoMovieVector3 => p,
    local: (p: IAutoMovieVector3): IAutoMovieVector3 => p,
    direction: (v: IAutoMovieVector3): IAutoMovieVector3 => v,
  };

  test("lifts before advancing forward and clears the stair riser within corner rounding", () => {
    const required = (z: number): number => (z >= 0.25 ? 0.3 : 0.08);
    const swing = prepareClimbStairsSwing(framed, required)(
      { ankle: { x: 0.1, y: 0.08, z: 0 }, rotation: IDENTITY },
      { ankle: { x: 0.1, y: 0.32, z: 0.6 }, rotation: IDENTITY },
    );
    const start = swing(0);
    const end = swing(1);
    assert.ok(Math.hypot(start.ankle.x - 0.1, start.ankle.y - 0.08, start.ankle.z) < 1e-12);
    assert.ok(Math.hypot(end.ankle.x - 0.1, end.ankle.y - 0.32, end.ankle.z - 0.6) < 1e-12);
    for (let i: number = 0; i <= 40; ++i) {
      const p = swing(i / 40).ankle;
      if (p.y < 0.08 + HUMAN_FOOT_BEARING - 1e-9) {
        assert.ok(Math.abs(p.z) < 1e-12, `advanced before clearing floor: z=${p.z}, y=${p.y}`);
      }
      assert.ok(
        p.y + PREPARE_HUMAN_CLEARANCE_PATH_RADIUS / 2 + 1e-6 >= required(p.z),
        `i=${i}: y=${p.y} < req(${p.z})=${required(p.z)}`,
      );
    }
  });
});
