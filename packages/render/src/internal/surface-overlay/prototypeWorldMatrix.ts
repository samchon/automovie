import * as THREE from "three";

import { MIRROR_X } from "../formation-instancing/MIRROR_X";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";

/**
 * World matrix of a carrier mesh's rest prototype frame.
 *
 * A mirrored population batch sets `scale.x = -1` on the mesh and premultiplies
 * each instance matrix by `MIRROR_X`, so its local geometry still stands in the
 * unmirrored prototype frame. Cancelling `MIRROR_X` recovers that rest frame;
 * every other mesh uses its own `matrixWorld`.
 */
export function prototypeWorldMatrix(
  mesh: THREE.Mesh,
  out: THREE.Matrix4 = new THREE.Matrix4(),
): THREE.Matrix4 {
  mesh.updateWorldMatrix(true, false);
  out.copy(mesh.matrixWorld);
  if (
    isInstancedMesh(mesh) &&
    mesh.userData.automovieSlots !== undefined &&
    mesh.scale.x < 0
  )
    out.multiply(MIRROR_X);
  return out;
}
