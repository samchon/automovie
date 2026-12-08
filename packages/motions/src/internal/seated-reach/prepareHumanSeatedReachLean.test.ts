import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { prepareHumanSeatedReachLean } from "./prepareHumanSeatedReachLean";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function roleAt(
  yaw: number,
  positions: Partial<Record<keyof typeof AutoMovieEngineBoneIndex, IAutoMovieVector3>>,
) {
  const bones: ({ worldPosition: IAutoMovieVector3; worldRotation: IAutoMovieQuaternion } | undefined)[] = [];
  for (const [bone, worldPosition] of Object.entries(positions)) {
    bones[AutoMovieEngineBoneIndex[bone as keyof typeof AutoMovieEngineBoneIndex]] = {
      worldPosition,
      worldRotation: IDENTITY,
    };
  }
  return { posture: { root: { x: 0, y: 0, z: 0 }, yaw }, bones };
}

describe("prepareHumanSeatedReachLean", () => {
  test("rotates a point forward about the body's left axis through each joint pivot in order", () => {
    // Facing +Z (yaw = 0), left axis is +X. Turning +90 deg about +X sends +Y to +Z.
    const lean = prepareHumanSeatedReachLean(
      roleAt(0, { hips: { x: 0, y: 0, z: 0 } }),
      [{ bone: "hips", room: 90 }],
      { x: 0.2, y: 1, z: 0 },
    );
    const atZero = lean(0);
    assert.ok(Math.hypot(atZero.x - 0.2, atZero.y - 1, atZero.z) < 1e-12);
    const atFull = lean(1);
    assert.ok(Math.hypot(atFull.x - 0.2, atFull.y, atFull.z - 1) < 1e-12);
  });

  test("turns the upper joint pivot along with the lower joint before applying the upper turn", () => {
    // Hips at (0,0,0) turn 90 deg: spine (0,1,0) -> (0,0,1), shoulder (0,2,0) -> (0,0,2).
    // Then spine turns another 90 deg about +X: vector (0,0,1) rotates to (0,-1,0),
    // placing shoulder at (0,0,1) + (0,-1,0) = (0,-1,1).
    const lean = prepareHumanSeatedReachLean(
      roleAt(0, { hips: { x: 0, y: 0, z: 0 }, spine: { x: 0, y: 1, z: 0 } }),
      [
        { bone: "hips", room: 90 },
        { bone: "spine", room: 90 },
      ],
      { x: 0, y: 2, z: 0 },
    );
    const end = lean(1);
    assert.ok(Math.hypot(end.x, end.y + 1, end.z - 1) < 1e-12);
  });

  test("rotates the lean axis by yaw so facing +X leans toward +X", () => {
    // Facing +X (yaw = 90 deg), left axis is (0, 0, -1). Turning +90 deg about -Z sends +Y to +X.
    const lean = prepareHumanSeatedReachLean(
      roleAt(90, { hips: { x: 0, y: 0, z: 0 } }),
      [{ bone: "hips", room: 90 }],
      { x: 0, y: 1, z: 0 },
    );
    const end = lean(1);
    assert.ok(Math.hypot(end.x - 1, end.y, end.z) < 1e-12);
  });
});
