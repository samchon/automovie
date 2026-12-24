import type * as THREE from "three";

import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import { listDrawnPieces } from "./listDrawnPieces";

/**
 * Write every number that places the drawn vertices of a mesh and its morph
 * regions, except the world matrix, into `key`: joints, morph weights and rest
 * positions.
 *
 * A pose has no version to compare, since joints are moved as plain objects.
 *
 * @param mesh The mesh.
 * @param key The numbers of the last placement, replaced.
 * @returns Whether one of them changed.
 */
export function renewSkinPlacement(mesh: THREE.Mesh, key: number[]): boolean {
  let changed: boolean = false;
  let length: number = 0;
  function put(value: number): void {
    if (key[length] !== value) {
      key[length] = value;
      changed = true;
    }
    ++length;
  }
  let placed: THREE.Skeleton | undefined;
  for (const piece of listDrawnPieces(mesh)) {
    const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined =
      piece.geometry.getAttribute("position");
    if (position !== undefined)
      put("version" in position ? position.version : position.data.version);
    // The regions of a part hang on its joints.
    if (isSkinnedMesh(piece) && piece.skeleton !== placed) {
      placed = piece.skeleton;
      for (const bone of placed.bones)
        for (const element of bone.matrixWorld.elements) put(element);
    }
    for (const weight of piece.morphTargetInfluences ?? []) put(weight);
  }
  if (key.length !== length) {
    key.length = length;
    changed = true;
  }
  return changed;
}
