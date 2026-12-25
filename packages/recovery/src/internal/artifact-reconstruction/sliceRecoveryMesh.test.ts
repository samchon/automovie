import assert from "node:assert/strict";
import { test } from "vitest";

import { sliceRecoveryMesh } from "./sliceRecoveryMesh";

test("takes triangles with their own points and the normals of the whole mesh", (): void => {
  const mesh = {
    positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
    normals: [0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, -1],
    indices: [0, 1, 2, 0, 2, 3],
  };
  const last = sliceRecoveryMesh(mesh, 1, 1);
  assert.deepEqual(last.indices, [0, 1, 2]);
  assert.deepEqual(last.positions, [0, 0, 0, 1, 1, 0, 0, 1, 0]);
  assert.deepEqual(last.normals, [0, 0, 1, 1, 0, 0, 0, 0, -1]);
  assert.deepEqual(sliceRecoveryMesh(mesh, 0, 2).indices, mesh.indices);
  assert.deepEqual(sliceRecoveryMesh(mesh, 0, 0).positions, []);
});
