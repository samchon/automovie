import type { IAutoMovieMesh, IAutoMovieModelOutput, IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { addSkinScaleTargets } from "./addSkinScaleTargets";
import { attachPreparedMeshBuffers } from "./attachPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "./readPreparedMeshBuffers";

const PLACES: readonly number[] = [1, 2, 3, -1, 0, 0, 0, 4, 0];

function partOf(mesh: object, attachedBone: string | null = null): IAutoMovieModelPart {
  return { id: "chest", name: null, material: null, transform: null, attachedBone, geometry: { type: "mesh", mesh } } as unknown as IAutoMovieModelPart;
}
function scaleOf(part: string, axis: "x" | "y" | "z"): IAutoMovieModelOutput {
  return { channel: "breath", factor: 1, to: { type: "scale", part, axis } };
}

test("gives a skin one target for each axis that scales it, and leaves every other part alone", (): void => {
  const mesh = { normals: [0, 0, 1, 0, 1, 0, 1, 0, 0], uvs: null, indices: [0, 1, 2], skin: { joints: [] },
    targets: [{ name: "smile", positions: [], normals: null }] } as unknown as IAutoMovieMesh;
  attachPreparedMeshBuffers(mesh, { positions: Float32Array.from(PLACES) });
  const skinned: IAutoMovieModelPart = partOf(mesh);
  const outputs: readonly IAutoMovieModelOutput[] = [scaleOf("chest", "y"), scaleOf("chest", "y"), scaleOf("tail", "x")];
  const { geometry }: IAutoMovieModelPart = addSkinScaleTargets(skinned, outputs);
  assert.ok(geometry.type === "mesh");
  const [smile, stretch, ...more] = geometry.mesh.targets!;
  assert.deepEqual([smile!.name, stretch!.name, more.length], ["smile", "#scale.y chest", 0]);
  assert.deepEqual([...stretch!.positions], [0, 2, 0, 0, 0, 0, 0, 4, 0]);
  assert.deepEqual([...stretch!.normals!].map((value) => value + 0), [0, 0, 0, 0, -1, 0, 0, 0, 0]);
  // The packed places are neither boxed nor taken from the mesh of the model.
  assert.ok(readPreparedMeshBuffers(geometry.mesh)?.positions);
  assert.equal(mesh.targets!.length, 1);
  assert.deepEqual(geometry.mesh.positions, PLACES);

  for (const [part, asked] of [
    [skinned, [scaleOf("tail", "x")]], [partOf(mesh, "chest"), outputs], [partOf({ ...mesh, skin: null }), outputs],
  ] as const)
    assert.equal(addSkinScaleTargets(part, asked), part);
});
