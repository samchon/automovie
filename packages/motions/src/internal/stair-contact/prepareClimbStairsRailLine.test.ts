import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { prepareClimbStairsRailLine } from "./prepareClimbStairsRailLine";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareClimbStairsRailLine", () => {
  test("returns null for a vertical bar whose axis lies within 60 degrees of vertical", () => {
    // Rotate +X by +90 deg about +Z to point straight up along +Y.
    const vertical = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90);
    const line = prepareClimbStairsRailLine(
      { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      {
        frame: { translation: { x: 0, y: 1, z: 0 }, rotation: vertical, scale: { x: 1, y: 1, z: 1 } },
        length: 2,
      },
    );
    assert.equal(line, null);
  });

  test("transforms a horizontal bar into world space and bounds its grip half-span by aperture", () => {
    const quarterY = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    // Model rotated +90 deg about +Y sends local +X to world -Z.
    const line = prepareClimbStairsRailLine(
      { position: { x: 1, y: 0.5, z: 2 }, rotation: quarterY },
      {
        frame: { translation: { x: 0, y: 0.5, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
        length: 4,
        aperture: 0.4,
      },
    );
    assert.ok(line !== null);
    // Half length 2 minus half aperture 0.2 = 1.8.
    assert.ok(Math.abs(line.end - 1.8) < 1e-12);
    assert.ok(Math.hypot(line.center.x - 1, line.center.y - 1, line.center.z - 2) < 1e-12);
    assert.ok(Math.hypot(line.along.x, line.along.y, line.along.z + 1) < 1e-12);
    assert.ok(Math.hypot(line.normal.x, line.normal.y - 1, line.normal.z) < 1e-12);
    // Clamping a distant point along the rail stops at center + end * along = (1, 1, 0.2).
    const clamped = line.point({ x: 1, y: 1, z: -10 });
    assert.ok(Math.hypot(clamped.x - 1, clamped.y - 1, clamped.z - 0.2) < 1e-12);
  });
});
