import * as THREE from "three";

import { fixShadowRole } from "../environment-lighting/fixShadowRole";
import { isMeshLambertMaterial } from "../three-kinds/isMeshLambertMaterial";
import type { ISurfaceGraphicMesh } from "./ISurfaceGraphicMesh";
import type { ISurfaceGraphicResource } from "./ISurfaceGraphicResource";

/**
 * A graphic mesh that casts no shadow, registered with its owner.
 */
export function surfaceGraphicMesh(
  geometry: THREE.BufferGeometry,
  material: THREE.MeshBasicMaterial | THREE.MeshLambertMaterial,
  owned: ISurfaceGraphicResource[],
): ISurfaceGraphicMesh {
  owned.push(geometry, material);
  const result: ISurfaceGraphicMesh = new THREE.Mesh(geometry, material);
  fixShadowRole(result, {
    cast: false,
    receive: isMeshLambertMaterial(material),
  });
  return result;
}
