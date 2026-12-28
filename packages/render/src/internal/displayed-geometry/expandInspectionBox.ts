import * as THREE from "three";

import { readInstancePlacement } from "../formation-instancing/readInstancePlacement";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isLine } from "../three-kinds/isLine";
import { isLineSegments2 } from "../three-kinds/isLineSegments2";
import { isMesh } from "../three-kinds/isMesh";
import { isPoints } from "../three-kinds/isPoints";

/** Include the visible geometry of one object in a world-space box. */
export function expandInspectionBox(
  object: THREE.Object3D,
  box: THREE.Box3,
  point: THREE.Vector3,
): void {
  function include(matrix: THREE.Matrix4): void {
    point.applyMatrix4(matrix);
    box.expandByPoint(point);
  }

  if (object.layers.mask === 0) return;

  // A screen-space line is a mesh of one widened quad per segment; its segments are its two instanced end attributes.
  if (isLineSegments2(object)) {
    const geometry: THREE.BufferGeometry = object.geometry;
    for (const end of ["instanceStart", "instanceEnd"])
      if (geometry.hasAttribute(end)) {
        const ends: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
          geometry.getAttribute(end);
        for (let i: number = 0; i < ends.count; i++) {
          point.fromBufferAttribute(ends, i);
          include(object.matrixWorld);
        }
      }
    return;
  }
  if (isMesh(object)) {
    if (isBatchedMesh(object)) return;
    if (!object.geometry.hasAttribute("position")) return;
    const count: number = object.geometry.getAttribute("position").count;
    if (!isInstancedMesh(object)) {
      for (let i: number = 0; i < count; i++) {
        object.getVertexPosition(i, point);
        include(object.matrixWorld);
      }
      return;
    }

    // The posed box in the mesh's space, then under every instance.
    const local: THREE.Box3 = new THREE.Box3();
    for (let i: number = 0; i < count; i++) {
      object.getVertexPosition(i, point);
      local.expandByPoint(point);
    }
    if (local.isEmpty()) return;
    const placement: THREE.Matrix4 = new THREE.Matrix4();
    const placed: THREE.Box3 = new THREE.Box3();
    for (let n: number = 0; n < object.count; n++) {
      readInstancePlacement(object, n, placement);
      placement.premultiply(object.matrixWorld);
      box.union(placed.copy(local).applyMatrix4(placement));
    }
  } else if (
    isLine(object) ||
    isPoints(object)
  ) {
    if (!object.geometry.hasAttribute("position")) return;
    const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
      object.geometry.getAttribute("position");
    for (let i: number = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i);
      include(object.matrixWorld);
    }
  }
}
