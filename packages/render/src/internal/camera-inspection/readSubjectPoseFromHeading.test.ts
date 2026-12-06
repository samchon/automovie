import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderViewerSubjectLens } from "../../scene/IAutoMovieRenderViewerSubjectLens";
import { readSubjectPoseFromHeading } from "./readSubjectPoseFromHeading";

const LENS: IAutoMovieRenderViewerSubjectLens = { fovDeg: 50, aspect: 16 / 9 };
const CLIP = { near: 0.1, far: 50 };

function target(yaw: number, pitch: number): number[] {
  const pose = readSubjectPoseFromHeading({ x: 1, y: 2, z: 3 }, { yaw, pitch }, LENS, CLIP);
  return [pose.target.x - 1, pose.target.y - 2, pose.target.z - 3].map(
    // Adding zero folds the -0 that rounding a tiny negative leaves.
    (value: number): number => Math.round(value * 1e12) / 1e12 + 0,
  );
}

describe("readSubjectPoseFromHeading", (): void => {
  test("aims one metre ahead: yaw 0 faces -Z, positive yaw faces -X and positive pitch looks up", (): void => {
    assert.deepEqual(target(0, 0), [0, 0, -1]);
    assert.deepEqual(target(90, 0), [-1, 0, 0]);
    assert.deepEqual(target(180, 0), [0, 0, 1]);
    assert.deepEqual(target(0, 90), [0, 1, 0]);
    assert.deepEqual(target(0, -30), [0, -0.5, -Math.round(Math.cos(Math.PI / 6) * 1e12) / 1e12]);
  });

  test("borrows the position and lens and keeps the clip range", (): void => {
    const position = { x: 1, y: 2, z: 3 };
    const pose = readSubjectPoseFromHeading(position, { yaw: 10, pitch: 5 }, LENS, CLIP);
    assert.equal(pose.position, position);
    assert.equal(pose.lens, LENS);
    assert.deepEqual([pose.near, pose.far], [0.1, 50]);
  });

  test("refuses a clip range that is not 0 < near < far", (): void => {
    for (const clip of [
      { near: 0, far: 1 },
      { near: -1, far: 1 },
      { near: 2, far: 2 },
      { near: 3, far: 2 },
    ])
      assert.throws(
        () => readSubjectPoseFromHeading({ x: 0, y: 0, z: 0 }, { yaw: 0, pitch: 0 }, LENS, clip),
        (error: unknown): boolean =>
          error instanceof RangeError &&
          error.message === `inspection clip range must satisfy 0 < near < far, not near=${clip.near} far=${clip.far}`,
      );
  });
});
