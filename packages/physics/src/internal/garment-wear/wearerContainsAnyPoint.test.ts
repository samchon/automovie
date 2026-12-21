import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { wearerContainsAnyPoint } from "./wearerContainsAnyPoint";

const createMeshWindingQuery =
  AutoMovieGeometryMeshInspectionOperations.createMeshWindingQuery;

/** Closed outward-oriented axis-aligned box `[x0,x1] x [y0,y1] x [z0,z1]`. */
function closedBox(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
): { positions: Float64Array; indices: Uint32Array } {
  const positions = Float64Array.of(
    x0, y0, z0, x1, y0, z0, x1, y1, z0, x0, y1, z0,
    x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1,
  );
  const indices = Uint32Array.of(
    0, 2, 1, 0, 3, 2, // -Z
    4, 5, 6, 4, 6, 7, // +Z
    0, 1, 5, 0, 5, 4, // -Y
    3, 7, 6, 3, 6, 2, // +Y
    0, 4, 7, 0, 7, 3, // -X
    1, 2, 6, 1, 6, 5, // +X
  );
  return { positions, indices };
}

describe("wearerContainsAnyPoint", () => {
  it("matches createMeshWindingQuery on interior, exterior, surface, edge-aligned, and vertex-aligned queries", () => {
    const mesh = closedBox(0, 1, 0, 1, 0, 1);
    const ref = createMeshWindingQuery({
      positions: Array.from(mesh.positions),
      indices: Array.from(mesh.indices),
      normals: null,
      uvs: null,
      skin: null,
    });
    const points: readonly (readonly [number, number, number])[] = [
      [0.5, 0.5, 0.5], // interior
      [0.25, 0.5, 0.5], // interior hitting diagonal edge of +X face
      [0.25, 0, 0.5], // on -Y face (surface -> not inside)
      [0, 0, 0], // on corner (surface -> not inside)
      [1, 0.5, 0.5], // on +X face (surface -> not inside)
      [-0.5, 0.5, 0.5], // exterior hitting diagonal of both -X and +X faces
      [-0.5, 0, 0], // exterior grazing vertex & edges
      [-0.5, 1, 0.5], // exterior grazing top edge
      [0.5, 0.5, 1.0001], // just outside
      [0.5, 0.5, 0.9999], // just inside
      [2, 2, 2], // outside AABB
    ];
    for (const pt of points) {
      const expected = ref(pt).inside;
      const actual = wearerContainsAnyPoint(mesh, Float64Array.of(pt[0], pt[1], pt[2]), true);
      assert.equal(actual, expected, `mismatch at (${pt.join(", ")})`);
    }
  });

  it("matches createMeshWindingQuery on a hollow shell (outer + inverted inner cavity)", () => {
    const outer = closedBox(0, 2, 0, 2, 0, 2);
    const inner = closedBox(0.5, 1.5, 0.5, 1.5, 0.5, 1.5);
    const positions = new Float64Array(outer.positions.length + inner.positions.length);
    positions.set(outer.positions, 0);
    positions.set(inner.positions, outer.positions.length);
    const indices = new Uint32Array(outer.indices.length + inner.indices.length);
    indices.set(outer.indices, 0);
    // Flip inner winding so cavity has winding number 0.
    for (let i = 0; i < inner.indices.length; i += 3) {
      indices[outer.indices.length + i] = 8 + inner.indices[i]!;
      indices[outer.indices.length + i + 1] = 8 + inner.indices[i + 2]!;
      indices[outer.indices.length + i + 2] = 8 + inner.indices[i + 1]!;
    }
    const mesh = { positions, indices };
    const ref = createMeshWindingQuery({
      positions: Array.from(positions),
      indices: Array.from(indices),
      normals: null,
      uvs: null,
      skin: null,
    });
    const points: readonly (readonly [number, number, number])[] = [
      [1, 1, 1], // inside inner cavity -> outside shell
      [0.25, 1, 1], // inside shell wall
      [1.75, 1, 1], // inside shell wall
      [0.5, 1, 1], // on cavity surface
      [-1, 1, 1], // outside
    ];
    for (const pt of points) {
      assert.equal(
        wearerContainsAnyPoint(mesh, Float64Array.of(pt[0], pt[1], pt[2]), true),
        ref(pt).inside,
        `mismatch at (${pt.join(", ")})`,
      );
    }
  });

  it("falls back cleanly to createMeshWindingQuery when the mesh has open boundary edges", () => {
    const box = closedBox(0, 1, 0, 1, 0, 1);
    const open = { positions: box.positions, indices: box.indices.subarray(0, box.indices.length - 3) };
    const ref = createMeshWindingQuery({
      positions: Array.from(open.positions),
      indices: Array.from(open.indices),
      normals: null,
      uvs: null,
      skin: null,
    });
    for (const pt of [[0.5, 0.5, 0.5], [0.2, 0.5, 0.5], [-0.5, 0.5, 0.5]] as const) {
      assert.equal(
        wearerContainsAnyPoint(open, Float64Array.of(pt[0], pt[1], pt[2]), true),
        ref(pt).inside,
      );
    }
  });
});
