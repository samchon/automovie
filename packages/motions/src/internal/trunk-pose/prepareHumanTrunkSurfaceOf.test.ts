import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieHumanoidSurfaces, IAutoMovieResolvedBone } from "@automovie/interface";

import { prepareHumanTrunkSurfaceOf } from "./prepareHumanTrunkSurfaceOf";

describe("prepareHumanTrunkSurfaceOf", () => {
  test("places the local surface point and normal into the bone's rotated world frame", () => {
    const local: IAutoMovieHumanoidSurfaces.IFrame = {
      bone: "chest",
      point: { x: 0, y: 0.1, z: 0.15 },
      normal: { x: 0, y: 0, z: 1 },
    };
    const place = prepareHumanTrunkSurfaceOf(local);
    const rot = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const bone: IAutoMovieResolvedBone = {
      bone: "chest",
      localRotation: rot,
      worldRotation: rot,
      worldPosition: { x: 1, y: 1.2, z: -2 },
    };
    const surface = place(bone);
    // +90 deg about +Y carries local +Z to world +X.
    assert.ok(AutoMovieEngineVector3.distance(surface.point, { x: 1.15, y: 1.3, z: -2 }) < 1e-12);
    assert.ok(AutoMovieEngineVector3.distance(surface.normal, { x: 1, y: 0, z: 0 }) < 1e-12);
  });
});
