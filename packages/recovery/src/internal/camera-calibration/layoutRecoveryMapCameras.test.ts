import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

import type { IRecoveryMapCameraBlock } from "./IRecoveryMapCameraBlock";
import { countRecoveryMapCameraUnknowns } from "./countRecoveryMapCameraUnknowns";
import { differentiateRecoveryMapCameras } from "./differentiateRecoveryMapCameras";
import { layoutRecoveryMapCameras } from "./layoutRecoveryMapCameras";
import { moveRecoveryMapCameras } from "./moveRecoveryMapCameras";
import { projectRecoveryMapCameraRow } from "./projectRecoveryMapCameraRow";

describe("layoutRecoveryMapCameras", (): void => {
  const identity: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const poses: IAutoMovieRecoveryMapPose[] = [
    { rotation: identity, translation: [0, 0, 0] },
    { rotation: identity, translation: [0, 0, 1] },
    { rotation: identity, translation: [1, 2, 3] },
  ];

  test("places the frame, the unit distance and the free cameras in order", (): void => {
    const layout: IRecoveryMapCameraBlock[] = layoutRecoveryMapCameras(4);
    assert.deepEqual(layout, [
      { freedom: "fixed", offset: 0, size: 0 },
      { freedom: "direction", offset: 0, size: 5 },
      { freedom: "free", offset: 5, size: 6 },
      { freedom: "free", offset: 11, size: 6 },
    ]);
    for (const cameras of [2, 3, 9])
      assert.equal(
        countRecoveryMapCameraUnknowns(cameras),
        layoutRecoveryMapCameras(cameras).reduce((sum: number, block: IRecoveryMapCameraBlock): number => sum + block.size, 0),
      );
  });

  test("keeps known cameras and moves the free one between them", (): void => {
    const layout: IRecoveryMapCameraBlock[] = layoutRecoveryMapCameras(3, ["fixed", "free", "fixed"]);
    const moved: IAutoMovieRecoveryMapPose[] = moveRecoveryMapCameras(layout, poses, [0, 0, 0, 5, 6, 7]);
    assert.deepEqual(moved.map((pose: IAutoMovieRecoveryMapPose): number[] => pose.translation), [[0, 0, 0], [5, 6, 8], [1, 2, 3]]);
    assert.throws(() => layoutRecoveryMapCameras(3, ["fixed"]), /one freedom per camera/u);
  });

  test("differentiates a camera at a known distance across its direction only", (): void => {
    const layout: IRecoveryMapCameraBlock[] = layoutRecoveryMapCameras(3);
    const tangents = differentiateRecoveryMapCameras(layout, poses);
    assert.deepEqual([tangents[0], tangents[2]], [null, null]);
    // The direction is z, so the row of the translation z vanishes and the rows
    // of x and y keep their length.
    const along: number[] = projectRecoveryMapCameraRow(layout[1]!, tangents[1]!, [1, 2, 3, 0, 0, 9]);
    assert.deepEqual([along.length, along.slice(0, 3), Math.hypot(along[3]!, along[4]!)], [5, [1, 2, 3], 0]);
    const across: number[] = projectRecoveryMapCameraRow(layout[1]!, tangents[1]!, [0, 0, 0, 3, 4, 0]);
    assert.ok(Math.abs(Math.hypot(across[3]!, across[4]!) - 5) <= 8 * Number.EPSILON);
    assert.deepEqual(projectRecoveryMapCameraRow(layout[0]!, null, [1, 2, 3, 4, 5, 6]), []);
    assert.deepEqual(projectRecoveryMapCameraRow(layout[2]!, null, [1, 2, 3, 4, 5, 6]), [1, 2, 3, 4, 5, 6]);
  });
});
