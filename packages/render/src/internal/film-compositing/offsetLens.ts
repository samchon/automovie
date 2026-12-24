import * as THREE from "three";

import { readCameraLens } from "../camera-inspection/readCameraLens";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isPerspectiveCamera } from "../three-kinds/isPerspectiveCamera";
import type { IOffsetLensEye } from "./IOffsetLensEye";

/**
 * Copy `base` into `scratch`, move its eye by `eye` metres along `base`'s world
 * right and up axes, and shear its projection so the plane at `focusDistance`
 * projects as it did from `base`, a camera of any class that divides by depth.
 */
export function offsetLens(
  scratch: THREE.PerspectiveCamera,
  base: THREE.Camera,
  eye: IOffsetLensEye,
  focusDistance: number,
): THREE.PerspectiveCamera {
  updateWorldPlacement(base);
  const position: THREE.Vector3 = new THREE.Vector3();
  const rotation: THREE.Quaternion = new THREE.Quaternion();
  const scale: THREE.Vector3 = new THREE.Vector3();
  base.matrixWorld.decompose(position, rotation, scale);
  const right: THREE.Vector3 = new THREE.Vector3(1, 0, 0).applyQuaternion(
    rotation,
  );
  const up: THREE.Vector3 = new THREE.Vector3(0, 1, 0).applyQuaternion(
    rotation,
  );

  if (isPerspectiveCamera(base)) scratch.copy(base, false);
  else {
    const { near, far } = readCameraLens(base);
    Object.assign(scratch, { near, far });
    scratch.layers.mask = base.layers.mask;
    scratch.coordinateSystem = base.coordinateSystem;
  }
  // The base may stand by a matrix its owner wrote; the scratch stands by the
  // moved eye.
  scratch.matrixAutoUpdate = true;
  scratch.matrixWorldAutoUpdate = true;
  scratch.position
    .copy(position)
    .addScaledVector(right, eye.x)
    .addScaledVector(up, eye.y);
  scratch.quaternion.copy(rotation);
  scratch.scale.set(1, 1, 1);
  scratch.updateMatrixWorld(true);

  // The base projection, its window shifted against the eye in proportion to
  // near / focusDistance.
  const elements: number[] = scratch.projectionMatrix.copy(
    base.projectionMatrix,
  ).elements;
  elements[8] = elements[8]! - (eye.x * elements[0]!) / focusDistance;
  elements[9] = elements[9]! - (eye.y * elements[5]!) / focusDistance;
  scratch.projectionMatrixInverse.copy(scratch.projectionMatrix).invert();
  return scratch;
}
