import assert from "node:assert/strict";
import { test, vi } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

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
  assert.deepEqual(
    adapter.prepareDisplacement()(0, { x: 0.1, y: 0, z: -0.2 }),
    { x: 0.1, y: 0, z: -0.2 },
  );
});

test("scales a displacement up by the source position's absolute morph influence", () => {
  const morphed: THREE.BufferGeometry = geometry();
  morphed.morphAttributes.position = [new THREE.BufferAttribute(new Float32Array(6), 3)];
  const mesh: THREE.Mesh = new THREE.Mesh(morphed);
  const adapter: ISurfaceVertexAdapter = createSurfaceVertexAdapter(mesh);
  mesh.morphTargetInfluences = [0.75];
  const displace: ReturnType<ISurfaceVertexAdapter["prepareDisplacement"]> =
    adapter.prepareDisplacement();
  const displaced: IAutoMovieVector3 = displace(0, { x: 1, y: 2, z: 0 });
  assert.deepEqual(displaced, { x: 4, y: 8, z: 0 });
  assert.deepEqual(displace(1, { x: -2, y: 1, z: 0 }), { x: -8, y: 4, z: 0 });
  morphed.morphTargetsRelative = true;
  assert.deepEqual(
    adapter.prepareDisplacement()(0, { x: 1, y: 2, z: 0 }),
    { x: 1, y: 2, z: 0 },
  );
  mesh.morphTargetInfluences = [1];
  morphed.morphTargetsRelative = false;
  assert.throws(
    () => adapter.prepareDisplacement()(0, { x: 1, y: 0, z: 0 }),
    { message: "Cannot compress a surface with zero source-position influence" },
  );
  const tenths: number = Math.fround(0.1);
  mesh.morphTargetInfluences = new Array<number>(10).fill(tenths);
  assert.throws(
    () => adapter.prepareDisplacement()(0, { x: 1, y: 0, z: 0 }),
    { message: "Cannot compress a surface with zero source-position influence" },
  );
  mesh.morphTargetInfluences[9] = Math.fround(0.099);
  assert.ok(adapter.prepareDisplacement()(0, { x: 1, y: 0, z: 0 }).x > 900);
});

test("solves one joint's skin once for the vertices that follow it alone", () => {
  const skinned: THREE.BufferGeometry = new THREE.BufferGeometry();
  skinned.setAttribute("position", new THREE.BufferAttribute(new Float32Array(12), 3));
  // Two vertices on the first joint, one on the second and one half on each.
  skinned.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(
    [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0], 4));
  skinned.setAttribute("skinWeight", new THREE.Float32BufferAttribute(
    [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0], 4));
  const bones: THREE.Bone[] = [new THREE.Bone(), new THREE.Bone()];
  const mesh: THREE.SkinnedMesh = new THREE.SkinnedMesh(skinned, new THREE.MeshBasicMaterial());
  mesh.add(...bones);
  mesh.bind(new THREE.Skeleton(bones));
  bones[0]!.scale.set(2, 2, 2);
  bones[1]!.scale.set(4, 4, 4);
  mesh.updateMatrixWorld(true);
  mesh.skeleton.update();
  const transforms = vi.spyOn(mesh, "applyBoneTransform");
  const displace: ReturnType<ISurfaceVertexAdapter["prepareDisplacement"]> =
    createSurfaceVertexAdapter(mesh).prepareDisplacement();
  const counted = (index: number): [number, number] => {
    const before: number = transforms.mock.calls.length;
    const { x } = displace(index, { x: 1, y: 0, z: 0 });
    return [x, transforms.mock.calls.length - before];
  };
  // Four basis images solve a transform; a solved joint needs none.
  for (const [index, x, calls] of [
    [0, 1 / 2, 4], [1, 1 / 2, 0], [2, 1 / 4, 4], [3, 1 / 3, 4], [3, 1 / 3, 4], [0, 1 / 2, 0],
  ] as const) {
    const [solved, made] = counted(index);
    assert.ok(Math.abs(solved - x) < 1e-12, `${index}: ${solved}`);
    assert.equal(made, calls, `calls at ${index}`);
  }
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
  const adapter: ISurfaceVertexAdapter = createSurfaceVertexAdapter(mesh);
  const displaced: IAutoMovieVector3 = adapter.prepareDisplacement()(0, {
    x: 1,
    y: -2,
    z: 4,
  });
  [0.5, -1, 2].forEach((value: number, axis: number): void => {
    assert.ok(Math.abs([displaced.x, displaced.y, displaced.z][axis]! - value) < 1e-12);
  });
  bone.scale.set(1e-6, 1e-6, 1e-6);
  mesh.updateMatrixWorld(true);
  mesh.skeleton.update();
  assert.ok(
    Math.abs(adapter.prepareDisplacement()(0, { x: 1, y: 0, z: 0 }).x * 1e-6 - 1) < 1e-6,
  );
  bone.scale.set(0, 1, 1);
  mesh.updateMatrixWorld(true);
  mesh.skeleton.update();
  assert.throws(
    () => adapter.prepareDisplacement()(0, { x: 1, y: 0, z: 0 }),
    { message: "Cannot compress a singular surface skin" },
  );
});
