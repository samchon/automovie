import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionCamera } from "@automovie/interface";

import { holdInspectionCamera } from "./holdInspectionCamera";

describe("holdInspectionCamera", (): void => {
  const delivery: { near: number; far: number } = { near: 0.1, far: 100 };
  const record: IAutoMovieInspectionCamera = {
    view: "film",
    projection: "perspective",
    position: { x: 0, y: 1, z: 5 },
    target: { x: 0, y: 1, z: 4 },
    up: { x: 0, y: 1, z: 0 },
    fovDeg: 40,
    metresPerPixel: null,
    near: 0.1,
    far: 100,
  };

  test("puts the target of an unaimed camera at the depth of what is drawn", (): void => {
    // The box's centre (2, 3, -5) is 10 m ahead along -z.
    assert.equal(
      holdInspectionCamera({
        ...{ record, delivery },
        bounds: { min: { x: 1, y: 2, z: -6 }, max: { x: 3, y: 4, z: -4 } },
      }),
      "0,1,5:0,1,-5",
    );
  });

  test("puts the target one radius past the near plane when nothing drawn is ahead", (): void => {
    // The box (3, 0, 4) across has radius 2.5 and lies behind the camera.
    assert.equal(
      holdInspectionCamera({
        record: { ...record, near: 0.5 },
        delivery: { near: 0.5, far: 100 },
        bounds: { min: { x: 0, y: 0, z: 8 }, max: { x: 3, y: 0, z: 12 } },
      }),
      "0,1,5:0,1,2",
    );
  });

  test("keeps an aimed camera's target and writes clips a fixed view would not take", (): void => {
    assert.equal(
      holdInspectionCamera({ record, delivery, bounds: null }),
      "0,1,5:0,1,4",
    );
    assert.equal(
      holdInspectionCamera({
        record: { ...record, near: 0.01, far: 7 },
        ...{ delivery, bounds: null },
      }),
      "0,1,5:0,1,4@clip=0.01,7",
    );
  });
});
