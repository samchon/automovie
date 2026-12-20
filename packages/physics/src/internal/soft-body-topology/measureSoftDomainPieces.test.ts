import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureSoftDomainPieces } from "./measureSoftDomainPieces";

const measureMeshPieces = AutoMovieGeometryMeshInspectionOperations.measureMeshPieces;

describe("measureSoftDomainPieces", () => {
  // A unit square of four particles, wound counter-clockwise about +z.
  const square = {
    id: "panel",
    rest: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
    mass: [0.1, 0.1, 0.1, 0.1],
    indices: [0, 1, 2, 0, 2, 3],
  };

  test("names the panel's open boundary by particle, in the faces' winding", () => {
    const pieces = measureSoftDomainPieces(square);
    assert.equal(pieces.length, 1);
    assert.deepEqual(pieces[0]!.boundaryCycles, [[0, 1, 2, 3]]);
  });

  test("measures exactly what the mesh reader measures for the particles as physical vertices", () => {
    const vertices = [0, 1, 2, 3];
    assert.deepEqual(
      measureSoftDomainPieces(square),
      measureMeshPieces(
        {
          positions: square.rest,
          indices: square.indices,
          normals: null,
          uvs: null,
          skin: null,
          physicalVertices: {
            sources: vertices.map((id) => ({ domain: "panel", id })),
            vertices,
          },
        },
        true,
      ),
    );
  });

  test("keeps a disconnected face as its own piece", () => {
    const pieces = measureSoftDomainPieces({
      id: "split",
      rest: [0, 0, 0, 1, 0, 0, 0, 1, 0, 5, 0, 0, 6, 0, 0, 5, 1, 0],
      mass: [1, 1, 1, 1, 1, 1],
      indices: [0, 1, 2, 3, 4, 5],
    });
    assert.deepEqual(
      pieces.map((piece) => piece.boundaryCycles),
      [[[0, 1, 2]], [[3, 4, 5]]],
    );
  });

  test("withholds the cycles of an inconsistently wound panel", () => {
    const [piece] = measureSoftDomainPieces({ ...square, indices: [0, 1, 2, 0, 3, 2] });
    assert.equal(piece!.consistentlyWound, false);
    assert.equal(piece!.boundaryCycles, null);
  });
});
