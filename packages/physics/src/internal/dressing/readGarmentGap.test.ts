import { AutoMovieGeometryMeshQueryHierarchyOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readGarmentGap } from "./readGarmentGap";

const face: number[] = [0, 0, 0, 2, 0, 0, 0, 2, 0];

for (const count of [32, 64])
  test(`the normal misses all ${count} distant panels without reading their corners`, (): void => {
    let reads = 0;
    const remote = Array.from({ length: count }, (_, i) => {
      const x = i + 2;
      return {
        ordinal: 3 * i, low: [x, 0, 0], high: [x + 1, 1, 0], centre: [x + 0.5, 0.5, 0],
        get cloth(): number[] {
          ++reads;
          return [x, 0, 0, x + 1, 0, 0, x, 1, 0];
        },
      };
    });
    const tree = AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy(remote);
    assert.equal(readGarmentGap(face, [tree]).gap, null);
    const near = {
      ordinal: 3 * count, low: [0, 0, 0], high: [2, 2, 0], centre: [1, 1, 0],
      cloth: face,
    };
    const mixed = AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy([...remote, near]);
    const hit = readGarmentGap(face, [mixed]);
    assert.equal(hit.panel?.ordinal, 3 * count);
    assert.equal(Math.abs(hit.gap!), 0);
    assert.equal(reads, 0);
  });

test("the reporting boundary includes either side and keeps the first layer at a tie", (): void => {
  function layer(z: number) {
    return AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy([{
      ordinal: 0, low: [0, 0, z], high: [2, 2, z], centre: [1, 1, z],
      cloth: [0, 0, z, 2, 0, z, 0, 2, z],
    }]);
  }
  for (const z of [-0.05, 0.05]) {
    const hit = readGarmentGap(face, [layer(z), layer(-z)]);
    assert.equal(hit.layer, 0);
    assert.equal(hit.gap, z);
    assert.equal(readGarmentGap(face, [layer(2 * z)]).gap, null);
  }
});

test("the reporting boundary preserves a rounded hit in translated coordinates", (): void => {
  // Subtracting the bounds gives 0.05000000000000001. Intersecting the
  // same plane gives exactly 0.05, so the broad phase must keep the face.
  for (const side of [-1, 1]) {
    const z = 0.051 * side;
    const plane = 0.101 * side;
    const triangle = (at: number) => [0, 0, at, 0.005, 0, at, 0, 0.001, at];
    const layer = AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy([{
      ordinal: 0, low: [0, 0, plane], high: [0.005, 0.001, plane], centre: [0.0025, 0.0005, plane],
      cloth: triangle(plane),
    }]);
    assert.equal(readGarmentGap(triangle(z), [layer]).gap, 0.05 * side);
  }
});
