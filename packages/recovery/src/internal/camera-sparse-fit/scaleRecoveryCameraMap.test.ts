import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieRecoveryMapState } from "@automovie/interface";

import { projectRecoveryMapPoint } from "../camera-calibration/projectRecoveryMapPoint";
import { scaleRecoveryCameraMap } from "./scaleRecoveryCameraMap";

test("reproduces the known length and leaves every pixel in place", (): void => {
  const map: IAutoMovieRecoveryMapState = {
    poses: [
      { rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: [0, 0, 0] },
      { rotation: [0, -1, 0, 1, 0, 0, 0, 0, 1], translation: [0.6, 0, 0.8] },
    ],
    landmarks: [
      { id: 7, point: [1, 2, 9], observations: [] },
      { id: 3, point: [-1, 0.5, 6], observations: [] },
    ],
  };
  const intrinsic: number[] = [500, 0, 320, 0, 510, 240, 0, 0, 1];
  const scaled: IAutoMovieRecoveryMapState = scaleRecoveryCameraMap(map, 3, 7, 1.8);
  const [a, b]: (readonly [number, number, number])[] = scaled.landmarks.map((landmark) => landmark.point);
  assert.ok(Math.abs(Math.hypot(a![0] - b![0], a![1] - b![1], a![2] - b![2]) - 1.8) <= 1e-12);
  for (const view of [0, 1])
    for (const at of [0, 1]) {
      const before = projectRecoveryMapPoint(map.poses[view]!, map.landmarks[at]!.point, intrinsic)!.pixel;
      const after = projectRecoveryMapPoint(scaled.poses[view]!, scaled.landmarks[at]!.point, intrinsic)!.pixel;
      assert.ok(Math.hypot(before[0] - after[0], before[1] - after[1]) <= 1e-9);
    }
  assert.throws(() => scaleRecoveryCameraMap(map, 3, 4, 1), /two landmarks of the map/u);
  assert.throws(() => scaleRecoveryCameraMap(map, 3, 3, 1), /distinct landmarks/u);
  assert.throws(() => scaleRecoveryCameraMap(map, 3, 7, 0), /positive length/u);
});
