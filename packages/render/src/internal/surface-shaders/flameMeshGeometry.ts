import type { IAutoMovieMesh } from "@automovie/interface";
import * as THREE from "three";

/**
 * A Three geometry over an engine mesh's positions, normals and indices.
 */
export function flameMeshGeometry(mesh: IAutoMovieMesh): THREE.BufferGeometry {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array(mesh.positions), 3),
  );
  geometry.setAttribute(
    "normal",
    new THREE.BufferAttribute(new Float32Array(mesh.normals ?? []), 3),
  );
  if (mesh.indices !== null) geometry.setIndex(Array.from(mesh.indices));
  return geometry;
}
