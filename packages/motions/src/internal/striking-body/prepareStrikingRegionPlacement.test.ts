import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareStrikingRegionPlacement } from "./prepareStrikingRegionPlacement";

describe("prepareStrikingRegionPlacement", () => {
  test("transforms the surface frame's local point and outward normal into world space", () => {
    const local: IAutoMovieHumanoidSurfaces.IFrame = {
      bone: "chest",
      point: { x: 0, y: 0.1, z: 0.2 },
      normal: { x: 0, y: 0, z: 1 },
    };
    const place = prepareStrikingRegionPlacement(local);
    const h: number = Math.SQRT1_2;
    // +90 deg about +Y carries local +Z to world +X.
    const bones: IAutoMovieResolvedBone[] = [];
    bones[AutoMovieEngineBoneIndex.chest] = {
      bone: "chest",
      localRotation: { x: 0, y: h, z: 0, w: h },
      worldRotation: { x: 0, y: h, z: 0, w: h },
      worldPosition: { x: 1, y: 1.2, z: -0.5 },
    };
    const placed = place(bones);
    assert.ok(Math.hypot(placed.point.x - 1.2, placed.point.y - 1.3, placed.point.z + 0.5) < 1e-12);
    assert.ok(Math.hypot(placed.normal.x - 1, placed.normal.y, placed.normal.z) < 1e-12);
  });
});
