import type * as THREE from "three";

import type { IShadowRole } from "./IShadowRole";
import { SHADOW_ROLES } from "./SHADOW_ROLES";

/**
 * Fix a mesh's part in shadows when it is made, for one that is no solid: an
 * open patch that guides the structural passes, or a print laid on another
 * surface, whose own shadow would only darken what it lies on.
 */
export function fixShadowRole(mesh: THREE.Mesh, role: IShadowRole): void {
  SHADOW_ROLES.set(mesh, role);
  mesh.castShadow = role.cast;
  mesh.receiveShadow = role.receive;
}
