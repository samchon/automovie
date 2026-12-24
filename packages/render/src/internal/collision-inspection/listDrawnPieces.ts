import type * as THREE from "three";

import { isMorphRegionMesh } from "../scene-assembly/isMorphRegionMesh";

/** The meshes that draw one part: its own, then the visible morph regions under it. */
export function listDrawnPieces(mesh: THREE.Mesh): THREE.Mesh[] {
  const pieces: THREE.Mesh[] = [mesh];
  for (const child of mesh.children)
    if (child.visible && isMorphRegionMesh(child)) pieces.push(child);
  return pieces;
}
