import * as THREE from "three";

import { readInstancePlacement } from "../formation-instancing/readInstancePlacement";
import { followInspectionSource } from "../inspection-identity/followInspectionSource";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";

/**
 * Give a drawn object its anchor's world placement, or world space when it has
 * none.
 */
export function placeInspectionObject(
  object: THREE.Object3D,
  anchor: THREE.Object3D | null,
  instance: THREE.Matrix4,
): void {
  if (anchor === null) {
    object.matrix.identity();
    if (object.parent !== null)
      object.matrix.copy(object.parent.matrixWorld).invert();
    object.updateMatrixWorld(true);
  } else if (
    isInstancedMesh(anchor) &&
    anchor.count > 0
  ) {
    readInstancePlacement(anchor, 0, instance);
    followInspectionSource(object, anchor, instance);
  } else followInspectionSource(object, anchor);
}
