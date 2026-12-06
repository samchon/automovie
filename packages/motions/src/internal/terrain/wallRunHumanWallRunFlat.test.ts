import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { wallRunHumanWallRunFlat } from "./wallRunHumanWallRunFlat";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.abs(actual.x - expected.x) <= 1e-15 &&
      actual.y === 0 &&
      Math.abs(actual.z - expected.z) <= 1e-15,
    `${actual.x}, ${actual.y}, ${actual.z}`,
  );
}

test("flattens a direction onto the ground and normalizes it", () => {
  near(wallRunHumanWallRunFlat({ x: 3, y: 7, z: 4 }), { x: 0.6, y: 0, z: 0.8 });
  near(wallRunHumanWallRunFlat({ x: 0, y: -2, z: -5 }), { x: 0, y: 0, z: -1 });
});
