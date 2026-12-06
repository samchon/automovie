import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { partitionHumanTracePath } from "./partitionHumanTracePath";

function at(x: number, y: number): IAutoMovieVector3 {
  return { x, y, z: 0 };
}

describe("partitionHumanTracePath", () => {
  test("cuts at the surface points beside a lift and marks each section", () => {
    // Points 0-1 on the surface, 2 lifted 10 mm, 3-4 on the surface again.
    const sections = partitionHumanTracePath(
      [at(0, 0), at(1, 0), at(2, 0.01), at(3, 0), at(4, 0)],
      0.001,
    );
    assert.deepEqual(sections, [
      { first: 0, last: 1, surface: true },
      { first: 1, last: 3, surface: false },
      { first: 3, last: 4, surface: true },
    ]);
  });

  test("keeps a path wholly on the surface in one section", () => {
    assert.deepEqual(
      partitionHumanTracePath([at(0, 0), at(1, 0.0005), at(2, -0.0005)], 0.001),
      [{ first: 0, last: 2, surface: true }],
    );
  });

  test("counts a point exactly at the touch height as on the surface", () => {
    assert.deepEqual(partitionHumanTracePath([at(0, 0.001), at(1, 0.002)], 0.001), [
      { first: 0, last: 1, surface: false },
    ]);
  });
});
