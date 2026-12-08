import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { readHumanSeatedReachResolution } from "./readHumanSeatedReachResolution";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function bonesWithHips(hips: IAutoMovieVector3): {
  bones: readonly ({ worldPosition: IAutoMovieVector3; worldRotation: IAutoMovieQuaternion } | undefined)[];
} {
  const bones: ({ worldPosition: IAutoMovieVector3; worldRotation: IAutoMovieQuaternion } | undefined)[] = [];
  bones[AutoMovieEngineBoneIndex.hips] = { worldPosition: hips, worldRotation: IDENTITY };
  return { bones };
}

describe("readHumanSeatedReachResolution", () => {
  test("equals sqrt(EPSILON) divided by the maximum arm swing arc length across roles", () => {
    // Arm 1: radius 0.5 m, total room 36 deg -> arc = 0.5 * (36 * pi / 180) = 0.1 * pi.
    // Arm 2: radius 1.0 m, total room 45 deg -> arc = 1.0 * (45 * pi / 180) = 0.25 * pi (larger).
    const res = readHumanSeatedReachResolution([
      [bonesWithHips({ x: 0, y: 0.5, z: 0 }), [{ bone: "hips", room: 20 }, { bone: "spine", room: 16 }], { x: 0, y: 1.0, z: 0 }],
      [bonesWithHips({ x: 0, y: 0.0, z: 0 }), [{ bone: "hips", room: 45 }], { x: 0, y: 1.0, z: 0 }],
    ]);
    const expected: number = Math.sqrt(Number.EPSILON) / (Math.PI / 4);
    assert.ok(Math.abs(res - expected) < 1e-18, `got ${res} vs ${expected}`);
  });

  test("floors zero swing at Number.MIN_VALUE", () => {
    const res = readHumanSeatedReachResolution([
      [bonesWithHips({ x: 0, y: 1, z: 0 }), [], { x: 0, y: 1, z: 0 }],
    ]);
    assert.equal(res, Math.sqrt(Number.EPSILON) / Number.MIN_VALUE);
  });
});
