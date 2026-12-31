import * as THREE from "three";

import { isBone } from "../three-kinds/isBone";
import type { ISkinPoseMesh } from "./ISkinPoseMesh";
import { measureSkinMatrix } from "./measureSkinMatrix";

/**
 * Greatest side of the body that a skin belongs to, metres in the frame of the mesh, or 0 for a
 * single joint.
 *
 * A skin can be a small piece, such as an eyelid. Its body is every bone of the trees that its
 * joints hang in, as they stand now. A joint that is no bone counts alone.
 */
export function measureSkinBody(
  mesh: Pick<ISkinPoseMesh, "skeleton" | "bindMatrixInverse">,
): number {
  const tops: Set<THREE.Object3D> = new Set();
  const seen: Set<THREE.Object3D> = new Set();
  for (const joint of mesh.skeleton.bones) {
    let top: THREE.Object3D = joint;
    while (!seen.has(top)) {
      seen.add(top);
      if (top.parent === null || !isBone(top.parent)) {
        tops.add(top);
        break;
      }
      top = top.parent;
    }
  }
  const box: THREE.Box3 = new THREE.Box3();
  const place: THREE.Vector3 = new THREE.Vector3();
  for (const top of tops)
    top.traverse((node: THREE.Object3D): void => {
      if (node === top || isBone(node))
        box.expandByPoint(place.setFromMatrixPosition(node.matrixWorld));
    });
  if (box.isEmpty()) return 0;
  box.getSize(place);
  const { size }: ReturnType<typeof measureSkinMatrix> = measureSkinMatrix(
    mesh.bindMatrixInverse.elements,
    0,
  );
  return Math.max(place.x, place.y, place.z) * (size / Math.sqrt(3));
}
