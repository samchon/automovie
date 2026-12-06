import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { wallRunHumanWallRunUpTo } from "./wallRunHumanWallRunUpTo";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

function nearVector(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} against ${JSON.stringify(expected)}`,
  );
}

function unit(v: IAutoMovieVector3): IAutoMovieVector3 {
  const length: number = Math.hypot(v.x, v.y, v.z);
  return { x: v.x / length, y: v.y / length, z: v.z / length };
}

test("turns +Y onto a wall's normal by the shortest arc", () => {
  for (const normal of [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 0, z: -1 },
    unit({ x: 0.3, y: 0.4, z: -0.5 }),
    unit({ x: -2, y: -1, z: 0.5 }),
  ]) {
    const q: IAutoMovieQuaternion = wallRunHumanWallRunUpTo(normal);
    nearVector(AutoMovieEngineQuaternion.rotateVector(q, UP), normal);
    // The shortest arc turns about an axis square to both, so it keeps the
    // horizontal direction square to the normal's lean.
    const axis: IAutoMovieVector3 = unit({ x: normal.z, y: 0, z: -normal.x });
    nearVector(AutoMovieEngineQuaternion.rotateVector(q, axis), axis);
  }
});

test("keeps +Y with no turn and flips it about +X when straight down", () => {
  assert.deepEqual(wallRunHumanWallRunUpTo(UP), AutoMovieEngineQuaternion.identity());
  const down: IAutoMovieQuaternion = wallRunHumanWallRunUpTo({ x: 0, y: -1, z: 0 });
  nearVector(AutoMovieEngineQuaternion.rotateVector(down, UP), { x: 0, y: -1, z: 0 });
  nearVector(
    AutoMovieEngineQuaternion.rotateVector(down, { x: 1, y: 0, z: 0 }),
    { x: 1, y: 0, z: 0 },
  );
});
