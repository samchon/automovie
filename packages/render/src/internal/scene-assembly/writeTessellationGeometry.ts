import type { IAutoMovieTessellation } from "@automovie/interface";
import * as THREE from "three";

/**
 * Write an engine tessellation's metre positions, unit normals and triangle
 * indices into a geometry, narrowing the coordinates to Float32 as drawn.
 * Returns the same geometry.
 */
export function writeTessellationGeometry(
  geometry: THREE.BufferGeometry,
  tessellation: IAutoMovieTessellation,
): THREE.BufferGeometry {
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(tessellation.positions, 3),
  );
  geometry.setAttribute(
    "normal",
    new THREE.Float32BufferAttribute(tessellation.normals, 3),
  );
  geometry.setIndex(tessellation.indices);
  return geometry;
}
