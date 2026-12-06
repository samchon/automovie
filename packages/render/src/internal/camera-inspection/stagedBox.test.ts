import type { IAutoMovieStageSetPiece } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { stagedBox } from "./stagedBox";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

describe("stagedBox", (): void => {
  const rest = { min: { x: -1, y: 0, z: -1 }, max: { x: 1, y: 2, z: 1 } };

  test("bounds the rest box's eight corners moved by the set piece's own placement", (): void => {
    const piece: IAutoMovieStageSetPiece = {
      node: "wall",
      model: "wall",
      position: { x: 10, y: 0, z: 0 },
      scale: { x: 2, y: 1, z: 1 },
    };
    const box = stagedBox(piece, rest);
    near(box.min.x, 8);
    near(box.min.y, 0);
    near(box.min.z, -1);
    near(box.max.x, 12);
    near(box.max.y, 2);
    near(box.max.z, 1);
  });

  test("swaps the extent of a quarter-turned piece onto the other axis", (): void => {
    const piece: IAutoMovieStageSetPiece = {
      node: "wall",
      model: "wall",
      position: { x: 0, y: 0, z: 0 },
      facingDeg: 90,
      scale: { x: 3, y: 1, z: 1 },
    };
    const box = stagedBox(piece, rest);
    near(box.max.x - box.min.x, 2);
    near(box.max.z - box.min.z, 6);
  });
});
