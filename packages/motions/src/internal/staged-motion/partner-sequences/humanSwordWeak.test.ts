import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { humanSwordWeak } from "./humanSwordWeak";

describe("humanSwordWeak", () => {
  const tool: IAutoMovieMotionHumanStrikingHeld.ITool = {
    side: "right",
    tip: { x: 0, y: 0, z: 0.9 },
    axis: { x: 0, y: 0, z: 1 },
    edge: { x: 0, y: 1, z: 0 },
    rolls: false,
    length: 0.9,
    span: [0, 0.9],
  };

  test("places the blade's weak (foible) one-sixth of its length back from the tip in the hand's world frame", () => {
    // Tip is at local (0, 0, 0.9); 1/6 of 0.9 = 0.15 back along +Z => local (0, 0, 0.75).
    const h: number = Math.SQRT1_2;
    // Quarter turn about +Y carries local +Z to world +X.
    const quarter: IAutoMovieQuaternion = { x: 0, y: h, z: 0, w: h };
    const weak = humanSwordWeak(tool, {
      point: { x: 1, y: 1.2, z: -0.5 },
      rotation: quarter,
    });
    assert.ok(Math.abs(weak.x - 1.75) < 1e-12);
    assert.ok(Math.abs(weak.y - 1.2) < 1e-12);
    assert.ok(Math.abs(weak.z + 0.5) < 1e-12);
  });
});
