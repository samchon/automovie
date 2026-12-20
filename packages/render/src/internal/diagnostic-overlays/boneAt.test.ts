import { AutoMovieGeometryMeshRayQueryOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieInspectionPickHit } from "@automovie/interface";
import * as THREE from "three";

import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import { boneAt } from "./boneAt";

const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];

function surface(object: THREE.Mesh): IInspectionSurface {
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  return {
    object,
    path: "hero",
    node: "hero",
    ranges: [{ start: 0, end: 3, material }],
    positions,
    vertices: [0, 1, 2],
    materials: [material],
    mirrored: false,
    caster: AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster({ positions, indices: [0, 1, 2], normals: null, uvs: null, skin: null }),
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

test("names the bone with the most blended weight at the picked point", () => {
  const mesh: THREE.SkinnedMesh = skinned();
  assert.deepEqual(boneAt(surface(mesh), 0, new THREE.Vector3(0, 0, 0)), { name: "hip", weight: 1 });
  assert.deepEqual(boneAt(surface(mesh), 0, new THREE.Vector3(1, 0, 0)), { name: "knee", weight: 1 });
  // At the third corner both bones weigh one half; the lower bone index wins the tie.
  const tie: IAutoMovieInspectionPickHit.IBone | null = boneAt(surface(mesh), 0, new THREE.Vector3(0, 1, 0));
  assert.deepEqual(tie, { name: "hip", weight: 0.5 });
});

test("names no bone on a rigid mesh", () => {
  assert.equal(boneAt(surface(new THREE.Mesh()), 0, new THREE.Vector3()), null);
});

test("accumulates duplicate influences across both banks and keeps a rounded tie", (): void => {
  const mesh: THREE.SkinnedMesh = skinned();
  const geometry: THREE.BufferGeometry = mesh.geometry;
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([
    0.5, 0, 0, 0, 0.25, 0, 0, 0, 0.5, 0.5, 0, 0,
  ], 4));
  geometry.setAttribute("skinIndex1", new THREE.Uint16BufferAttribute([
    0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0,
  ], 4));
  geometry.setAttribute("skinWeight1", new THREE.Float32BufferAttribute([
    0.5, 0, 0, 0, 0.25, 0.5, 0, 0, 0, 0, 0, 0,
  ], 4));
  const posed: IInspectionSurface = surface(mesh);
  const tie = boneAt(posed, 0, new THREE.Vector3(0.5, 0, 0), [
    0.5 - Number.EPSILON, 0.5 + Number.EPSILON, 0,
  ]);
  assert.equal(tie?.name, "hip");
  const knee = boneAt(posed, 0, new THREE.Vector3(0.75, 0, 0), [0.25, 0.75, 0]);
  assert.ok(knee && knee.name === "knee" && Math.abs(knee.weight - 0.75) < 1e-15);
});
