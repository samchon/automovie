import * as THREE from "three";

import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { expandInspectionBox } from "./expandInspectionBox";

/**
 * Measure the posed world bounds of drawn geometry.
 *
 * Include inspection line endpoints. Omit sprites and batched meshes.
 * Return null when nothing is measurable.
 */
export function measureInspectionBounds(
  root: THREE.Object3D,
): IAutoMovieRenderViewerSubjectBounds | null {
  updateWorldPlacement(root, true);
  const box: THREE.Box3 = new THREE.Box3();
  const point: THREE.Vector3 = new THREE.Vector3();
  root.traverseVisible((object: THREE.Object3D): void => {
    expandInspectionBox(object, box, point);
  });
  if (box.isEmpty()) return null;
  return {
    min: { x: box.min.x, y: box.min.y, z: box.min.z },
    max: { x: box.max.x, y: box.max.y, z: box.max.z },
  };
}
