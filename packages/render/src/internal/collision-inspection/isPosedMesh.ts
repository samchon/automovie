import * as THREE from "three";

import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import { drawsMorphTargets } from "./drawsMorphTargets";

/**
 * Whether a mesh's vertices move within its own frame: by joints, by morph
 * targets or by a reader of its own class.
 */
export function isPosedMesh(mesh: THREE.Mesh): boolean {
  return (
    isSkinnedMesh(mesh) ||
    drawsMorphTargets(mesh) ||
    mesh.getVertexPosition !== THREE.Mesh.prototype.getVertexPosition
  );
}
