import * as THREE from "three";

import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isMesh } from "../three-kinds/isMesh";
import { DEPTH_OFFSET_KEY } from "./DEPTH_OFFSET_KEY";

/**
 * Order what glows inside a transparent hull, such as a flame in the glass of a
 * lantern, before the hull.
 *
 * Both have nearly the same centre, so their depths alone would let the order
 * change with the view. The depths of two centres differ by no more than the
 * distance between them. With that distance as its offset the content is
 * never nearer than the hull, seen from anywhere.
 *
 * @param content The mesh inside.
 * @param root The object whose meshes may hold it.
 */
export function orderInsideContainers(
  content: THREE.Mesh,
  root: THREE.Object3D,
): void {
  updateWorldPlacement(root, true);
  const centre: THREE.Vector3 = readCentre(content);
  const box: THREE.Box3 = new THREE.Box3();
  let offset: number = 0;
  let held: boolean = false;
  root.traverse((object: THREE.Object3D): void => {
    if (object === content || !isMesh(object)) return;
    const materials: readonly THREE.Material[] = [object.material].flat();
    if (!materials.some(({ transparent }): boolean => transparent)) return;
    if (object.geometry.boundingBox === null)
      object.geometry.computeBoundingBox();
    box.copy(object.geometry.boundingBox!).applyMatrix4(object.matrixWorld);
    if (!box.containsPoint(centre)) return;
    held = true;
    offset = Math.max(offset, readCentre(object).distanceTo(centre));
  });
  content.userData[DEPTH_OFFSET_KEY] = held ? offset + TIE : 0;
}

/**
 * Metres that end the tie of two equal depths: more than the rounding of a
 * position a million kilometres away, and less than any part is long.
 */
const TIE = 1e-6;

/** The centre that three.js sorts a mesh by, in the world. */
function readCentre(mesh: THREE.Mesh): THREE.Vector3 {
  if (mesh.geometry.boundingSphere === null)
    mesh.geometry.computeBoundingSphere();
  return mesh.geometry.boundingSphere!.center.clone().applyMatrix4(
    mesh.matrixWorld,
  );
}
