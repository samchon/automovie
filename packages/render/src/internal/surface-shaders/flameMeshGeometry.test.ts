import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { flameMeshGeometry } from "./flameMeshGeometry";

function mesh(normals: number[] | null, indices: number[] | null): IAutoMovieMesh {
  return {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    normals,
    uvs: null,
    indices,
    skin: null,
  };
}

describe("flameMeshGeometry", (): void => {
  test("copies positions and normals into float32 attributes and sets the index", (): void => {
    const geometry = flameMeshGeometry(mesh([0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 1, 2]));
    assert.deepEqual([...geometry.getAttribute("position").array], [0, 0, 0, 1, 0, 0, 0, 1, 0]);
    assert.equal(geometry.getAttribute("normal").count, 3);
    assert.deepEqual([...geometry.getIndex()!.array], [0, 1, 2]);
    geometry.dispose();
  });

  test("leaves a mesh without indices non-indexed and a mesh without normals with an empty normal attribute", (): void => {
    const geometry = flameMeshGeometry(mesh(null, null));
    assert.equal(geometry.getIndex(), null);
    assert.equal(geometry.getAttribute("normal").count, 0);
    geometry.dispose();
  });
});
