import type * as THREE from "three";

import type { IVertexDeformation } from "./IVertexDeformation";
import { VERTEX_DEFORMATIONS } from "./VERTEX_DEFORMATIONS";
import { readVertexDeformations } from "./readVertexDeformations";

/**
 * Bind the functions that place a mesh's vertices, in evaluation order,
 * replacing any earlier list. A clone of the mesh keeps the list.
 */
export function bindVertexDeformations(
  mesh: THREE.Mesh,
  deformations: readonly IVertexDeformation[],
): void {
  if (deformations.length === 0) {
    VERTEX_DEFORMATIONS.delete(mesh);
    return;
  }
  VERTEX_DEFORMATIONS.set(mesh, deformations);
  if (!Object.hasOwn(mesh, "clone")) mesh.clone = cloneDeformedMesh;
}

function cloneDeformedMesh<T extends THREE.Mesh>(
  this: T,
  recursive?: boolean,
): T {
  const cloned: T = Object.getPrototypeOf(this).clone.call(this, recursive);
  bindVertexDeformations(cloned, readVertexDeformations(this));
  return cloned;
}
