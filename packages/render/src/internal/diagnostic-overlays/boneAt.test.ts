import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IAutoMovieRenderPickDescriber } from "../../scene/inspection/IAutoMovieRenderPickDescriber";
import { createSkinRest } from "../scene-assembly/createSkinRest";
import { boneAt } from "./boneAt";

const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];

/** The hit at (x, y) of the triangle, which are its own corner weights. */
function at(
  object: THREE.Mesh,
  x: number,
  y: number,
  barycentric: readonly [number, number, number] = [1 - x - y, x, y],
): IAutoMovieRenderPickDescriber.IHit {
  return {
    object,
    path: "hero",
    node: "hero",
    material: new THREE.MeshBasicMaterial(),
    vertices: [0, 1, 2],
    corners: positions,
    barycentric,
    point: { x, y, z: 0 },
    surface: { path: "hero", topology: "sha256:hero", corner: 0, barycentric: [...barycentric] },
  };
}

function skinned(): THREE.SkinnedMesh {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(positions), 3));
  // Vertex 0 rides the hip, vertex 1 the knee, vertex 2 both evenly.
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute([0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0], 4));
  const hip: THREE.Bone = new THREE.Bone();
  hip.name = "hip";
  const knee: THREE.Bone = new THREE.Bone();
  knee.name = "knee";
  hip.add(knee);
  const mesh: THREE.SkinnedMesh = new THREE.SkinnedMesh(geometry, new THREE.MeshBasicMaterial());
  mesh.add(hip);
  mesh.bind(new THREE.Skeleton([hip, knee]));
  return mesh;
}

test("names the bone with the most blended weight at the picked point", (): void => {
  const mesh: THREE.SkinnedMesh = skinned();
  assert.deepEqual(boneAt(at(mesh, 0, 0)), { name: "hip", weight: 1 });
  assert.deepEqual(boneAt(at(mesh, 1, 0)), { name: "knee", weight: 1 });
  // At the third corner both bones weigh one half; the lower bone index wins the tie.
  assert.deepEqual(boneAt(at(mesh, 0, 1)), { name: "hip", weight: 0.5 });
  mesh.skeleton.bones[1]!.name = "";
  assert.deepEqual(boneAt(at(mesh, 1, 0)), { name: "1", weight: 1 });
});

test("names no bone on a rigid mesh", (): void => {
  assert.equal(boneAt(at(new THREE.Mesh(), 0, 0)), null);
});

test("accumulates duplicate influences of a joint beyond the attributes and keeps a rounded tie", (): void => {
  const mesh: THREE.SkinnedMesh = skinned();
  const geometry: THREE.BufferGeometry = mesh.geometry;
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([
    0.5, 0, 0, 0, 0.25, 0, 0, 0, 0.5, 0.5, 0, 0,
  ], 4));
  geometry.setAttribute("skinRest", new THREE.Float32BufferAttribute([0, 1, 1, 2, 3, 0], 2));
  geometry.userData.automovieSkinRest = createSkinRest([0, 0.5, 1, 0.25, 1, 0.5]);
  const tie = boneAt(at(mesh, 0.5, 0, [0.5 - Number.EPSILON, 0.5 + Number.EPSILON, 0]));
  assert.equal(tie?.name, "hip");
  const knee = boneAt(at(mesh, 0.75, 0));
  assert.ok(knee && knee.name === "knee" && Math.abs(knee.weight - 0.75) < 1e-15);
});
