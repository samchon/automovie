import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareHumanReachVariationWidth } from "./prepareHumanReachVariationWidth";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const TARGET: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: { position: { x: 0, y: 1, z: 0.5 }, rotation: IDENTITY },
};

describe("prepareHumanReachVariationWidth", () => {
  test("returns undefined when the goal declares no positional tolerance", () => {
    const width = prepareHumanReachVariationWidth({
      effector: { type: "hand", side: "right" },
      target: TARGET,
    });
    assert.equal(width(IDENTITY, { x: 1, y: 0, z: 0 }), undefined);
  });

  test("returns twice the radius for a ball tolerance in any orientation", () => {
    const width = prepareHumanReachVariationWidth({
      effector: { type: "hand", side: "right" },
      target: TARGET,
      tolerance: { position: { type: "ball", radius: 0.045 } },
    });
    assert.ok(Math.abs(width(IDENTITY, { x: 0, y: 1, z: 0 })! - 0.09) < 1e-12);
    assert.ok(
      Math.abs(
        width({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, { x: 1, y: 0, z: 0 })! - 0.09,
      ) < 1e-12,
    );
  });

  test("projects a box tolerance into the target's local frame along the travel direction", () => {
    // Box extents: dx = 0.2, dy = 0.4, dz = 0.6.
    const width = prepareHumanReachVariationWidth({
      effector: { type: "hand", side: "left" },
      target: TARGET,
      tolerance: {
        position: {
          type: "box",
          lower: { x: -0.1, y: -0.2, z: -0.3 },
          upper: { x: 0.1, y: 0.2, z: 0.3 },
        },
      },
    });
    assert.ok(Math.abs(width(IDENTITY, { x: 1, y: 0, z: 0 })! - 0.2) < 1e-12);
    // Rotating the box +90 deg about +Y sends local +Z to world +X, so world +X maps to local +Z (extent 0.6).
    const quarterY: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    assert.ok(Math.abs(width(quarterY, { x: 1, y: 0, z: 0 })! - 0.6) < 1e-12);
    // Diagonal (1/sqrt(2), 1/sqrt(2), 0) in identity frame: (0.2 + 0.4) / sqrt(2).
    const diag: number = Math.SQRT1_2;
    assert.ok(Math.abs(width(IDENTITY, { x: diag, y: diag, z: 0 })! - 0.6 * diag) < 1e-12);
  });
});
