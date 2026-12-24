import type { IAutoMovieSoftBodySurface } from "@automovie/interface";
import * as THREE from "three";

import { softBodyBoundingSphere } from "./softBodyBoundingSphere";

/**
 * Copy canonical buffers; index representation remains the installed SDK's.
 */
export function fillSoftBodyGeometry(
  geometry: THREE.BufferGeometry,
  surface: IAutoMovieSoftBodySurface,
  index?: THREE.BufferAttribute,
): void {
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(surface.mesh.positions, 3),
  );
  geometry.setAttribute(
    "normal",
    new THREE.Float32BufferAttribute(surface.mesh.normals ?? [], 3),
  );
  geometry.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(surface.mesh.uvs ?? [], 2),
  );
  geometry.setIndex(index ?? Array.from(surface.mesh.indices ?? []));
  geometry.boundingSphere = softBodyBoundingSphere(surface);
}
