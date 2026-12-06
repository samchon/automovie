import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildDrawnEdges } from "./buildDrawnEdges";

describe("buildDrawnEdges", (): void => {
  test("lists each triangle's edges in winding order, keeping only an edge's first-seen direction", (): void => {
    // Two triangles of a quad share the diagonal 0-2, seen first as 2->0.
    assert.deepEqual(buildDrawnEdges(Uint32Array.of(0, 1, 2, 0, 2, 3)), [
      [0, 1],
      [1, 2],
      [2, 0],
      [2, 3],
      [3, 0],
    ]);
  });

  test("returns nothing for no triangles", (): void => {
    assert.deepEqual(buildDrawnEdges(new Uint32Array(0)), []);
  });

  test("counts a closed tetrahedron's six edges once each", (): void => {
    const edges = buildDrawnEdges(Uint32Array.of(0, 1, 2, 0, 3, 1, 1, 3, 2, 2, 3, 0));
    assert.equal(edges.length, 6);
  });
});
