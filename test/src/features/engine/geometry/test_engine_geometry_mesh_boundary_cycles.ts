import {
  AutoMovieEngineGeometry,
  AutoMovieEngineSoftBody,
} from "@automovie/engine";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshPiece,
  IAutoMovieSoftBodyDomain,
} from "@automovie/interface";
import { strict as assert } from "node:assert";

import { softPanel } from "../../internal/softPanel";

/**
 * Read ordered source vertices along the rims of an indexed material surface.
 *
 * Scenarios:
 * 1. A regular 3-by-2 soft panel exposes its six outside lattice vertices
 *    through the mesh topology entry. The ordinary summary omits cycles.
 * 2. One connected panel with two independent holes has three oriented rims.
 *    The outer cycle follows the panel's winding and both holes oppose it.
 * 3. A flipped neighbor still has a boundary component, but its stored winding
 *    gives no consistent directed cycle.
 * 4. Two coincident panels with different material vertex identities keep
 *    separate source indices for their rims.
 */
export function test_engine_geometry_mesh_boundary_cycles(): void {
  const domain: IAutoMovieSoftBodyDomain = softPanel({ columns: 3, rows: 2 });
  const { mesh: panel } = AutoMovieEngineSoftBody.prepareSoftBodySurfaceGeometry(
    domain,
  )({
    domain: domain.id,
    state: null,
    step: 0,
    time: 0,
    positions: domain.rest,
    velocities: new Array<number>(domain.rest.length).fill(0),
    maxSpeed: 0,
    maxStrain: 0,
    contacts: 0,
  });
  const ordinary: IAutoMovieMeshPiece[] =
    AutoMovieEngineGeometry.measureMeshPieces(panel);
  assert.equal(ordinary.length, 1);
  assert.equal(Object.hasOwn(ordinary[0]!, "boundaryCycles"), false);

  const prepared: IAutoMovieMeshPiece[] =
    AutoMovieEngineGeometry.measureMeshPieces(panel, true);
  assert.equal(prepared[0]!.boundaryLoops, 1);
  assert.deepEqual(prepared[0]!.boundaryCycles, [[0, 3, 4, 5, 2, 1]]);

  const trouserPattern: IAutoMovieMesh = twoHolePattern();
  const pieces: IAutoMovieMeshPiece[] =
    AutoMovieEngineGeometry.measureMeshPieces(trouserPattern, true);
  assert.equal(pieces.length, 1);
  assert.equal(pieces[0]!.boundaryLoops, 3);
  assert.deepEqual(pieces[0]!.boundaryCycles, [
    [0, 6, 12, 18, 19, 20, 21, 22, 23, 17, 11, 5, 4, 3, 2, 1],
    [7, 8, 14, 13],
    [9, 10, 16, 15],
  ]);

  const flipped: number[] = [...panel.indices!];
  [flipped[0], flipped[1]] = [flipped[1]!, flipped[0]!];
  const reversed: IAutoMovieMeshPiece[] =
    AutoMovieEngineGeometry.measureMeshPieces(
      { ...panel, indices: flipped },
      true,
    );
  assert.equal(reversed[0]!.boundaryLoops, 1);
  assert.equal(reversed[0]!.consistentlyWound, false);
  assert.equal(reversed[0]!.boundaryCycles, null);

  const firstTriangle: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const vertexIds: number[] = [0, 1, 2, 3, 4, 5];
  const separate: IAutoMovieMeshPiece[] = AutoMovieEngineGeometry.measureMeshPieces(
    {
      positions: [...firstTriangle, ...firstTriangle],
      indices: vertexIds,
      normals: null,
      uvs: null,
      skin: null,
      physicalVertices: {
        sources: vertexIds.map((id: number) => ({ domain: "fabric", id })),
        vertices: vertexIds,
      },
    },
    true,
  );
  assert.deepEqual(
    separate.map((piece: IAutoMovieMeshPiece) => piece.boundaryCycles),
    [[[0, 1, 2]], [[3, 4, 5]]],
  );
}

/** A planar rest topology with one outside rim and two separate holes. */
function twoHolePattern(): IAutoMovieMesh {
  const columns: number = 6;
  const rows: number = 4;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row < rows; ++row)
    for (let column: number = 0; column < columns; ++column)
      positions.push(column / 8, row / 8, 0);
  for (let row: number = 0; row + 1 < rows; ++row)
    for (let column: number = 0; column + 1 < columns; ++column) {
      if (row === 1 && (column === 1 || column === 3)) continue;
      const first: number = row * columns + column;
      const next: number = first + columns;
      indices.push(first, next, first + 1, first + 1, next, next + 1);
    }
  return { positions, indices, normals: null, uvs: null, skin: null };
}
