import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISurfaceVertexAdapter } from "./ISurfaceVertexAdapter";
import { createSurfaceVertexAdapter } from "./createSurfaceVertexAdapter";

function geometry(): THREE.BufferGeometry {
  const built: THREE.BufferGeometry = new THREE.BufferGeometry();
  built.setAttribute("position", new THREE.BufferAttribute(new Float32Array([1, 2, 3, 4, 5, 6]), 3));
  return built;
}

test("reads a rigid vertex and passes a displacement through unchanged", () => {
  const adapter: ISurfaceVertexAdapter = createSurfaceVertexAdapter(new THREE.Mesh(geometry()));
  assert.deepEqual(adapter.point(1), { x: 4, y: 5, z: 6 });
  assert.deepEqual(adapter.displacement(0, { x: 0.1, y: 0, z: -0.2 }), { x: 0.1, y: 0, z: -0.2 });
});

test("scales a displacement up by the source position's absolute morph influence", () => {
  const morphed: THREE.BufferGeometry = geometry();
  morphed.morphAttributes.position = [new THREE.BufferAttribute(new Float32Array(6), 3)];
  const mesh: THREE.Mesh = new THREE.Mesh(morphed);
  mesh.morphTargetInfluences = [0.75];
  const displaced: IAutoMovieVector3 = createSurfaceVertexAdapter(mesh).displacement(0, { x: 1, y: 2, z: 0 });
  assert.deepEqual(displaced, { x: 4, y: 8, z: 0 });
  morphed.morphTargetsRelative = true;
  assert.deepEqual(createSurfaceVertexAdapter(mesh).displacement(0, { x: 1, y: 2, z: 0 }), { x: 1, y: 2, z: 0 });
  mesh.morphTargetInfluences = [1];
  morphed.morphTargetsRelative = false;
  assert.throws(() => createSurfaceVertexAdapter(mesh).displacement(0, { x: 1, y: 0, z: 0 }), {
    message: "Cannot compress a surface with zero source-position influence",
  });
});

test("undoes a skin's linear part on a displacement", () => {
  const skinned: THREE.BufferGeometry = geometry();
  skinned.setAttribute("skinIndex", new THREE.Uint16BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0], 4));
  skinned.setAttribute("skinWeight", new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0], 4));
  const bone: THREE.Bone = new THREE.Bone();
  const mesh: THREE.SkinnedMesh = new THREE.SkinnedMesh(skinned, new THREE.MeshBasicMaterial());
  mesh.add(bone);
  mesh.bind(new THREE.Skeleton([bone]));
  // Doubling the bone after binding doubles every skinned displacement, so the adapter halves it.
  bone.scale.set(2, 2, 2);
  mesh.updateMatrixWorld(true);
  mesh.skeleton.update();
  const displaced: IAutoMovieVector3 = createSurfaceVertexAdapter(mesh).displacement(0, { x: 1, y: -2, z: 4 });
  [0.5, -1, 2].forEach((value: number, axis: number): void => {
    assert.ok(Math.abs([displaced.x, displaced.y, displaced.z][axis]! - value) < 1e-12);
  });
  bone.scale.set(0, 1, 1);
  mesh.updateMatrixWorld(true);
  mesh.skeleton.update();
  assert.throws(() => createSurfaceVertexAdapter(mesh).displacement(0, { x: 1, y: 0, z: 0 }), {
    message: "Cannot compress a singular surface skin",
  });
});
