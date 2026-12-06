import type { IAutoMovieMeshPiece } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readSoftClothCuff } from "./readSoftClothCuff";

/**
 * A connected, consistently wound piece with the given rims: an open cup has
 * one, an open tube two and a closed chamber none.
 */
function piece(
  firstTriangle: number,
  boundaryCycles: number[][] | null,
): IAutoMovieMeshPiece {
  return {
    firstTriangle,
    vertices: 8,
    edges: 20,
    faces: 10,
    boundaryLoops: boundaryCycles?.length ?? 0,
    boundaryCycles,
    euler: 2 - (boundaryCycles?.length ?? 0),
    manifold: boundaryCycles !== null,
    orientable: boundaryCycles === null ? null : true,
    consistentlyWound: boundaryCycles !== null,
    genus: boundaryCycles === null ? null : 0,
  };
}

describe("readSoftClothCuff", () => {
  test("returns a cup's rim in its own winding and start, not rotated to the marker", () => {
    assert.deepEqual(readSoftClothCuff([piece(0, [[4, 5, 6, 7]])], 6), [4, 5, 6, 7]);
  });

  test("refuses a marker off the opening", () => {
    assert.equal(readSoftClothCuff([piece(0, [[4, 5, 6, 7]])], 2), undefined);
  });

  test("refuses a chamber with a second opening", () => {
    assert.equal(
      readSoftClothCuff([piece(0, [[1, 0, 3, 2], [4, 5, 6, 7]])], 4),
      undefined,
    );
  });

  test("refuses a closed chamber, which has no opening", () => {
    assert.equal(readSoftClothCuff([piece(0, [])], 4), undefined);
  });

  test("refuses a cloth of two disconnected cups even when the first holds the marker", () => {
    assert.equal(
      readSoftClothCuff([piece(0, [[4, 5, 6, 7]]), piece(10, [[12, 13, 14, 15]])], 6),
      undefined,
    );
  });

  test("refuses a nonmanifold or inconsistently wound piece, whose rims are unread", () => {
    assert.equal(readSoftClothCuff([piece(0, null)], 4), undefined);
  });
});
