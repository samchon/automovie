import * as THREE from "three";

import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { fitCameraAspect } from "./fitCameraAspect";

/**
 * Prepare one camera that takes the place of another in a picture.
 *
 * Each call brings the copy to where the source stands in the world now, with
 * its lens and the picture's aspect, so the source keeps the aspect it has. A
 * source fixed to a moving thing is copied at its place in the world. The copy
 * is one object for as long as the sources are of one class, because three.js
 * keeps drawing targets by camera.
 *
 * @returns A function that takes the source and the aspect, and returns the
 *   copy.
 */
export function prepareCameraCopy(): (
  source: THREE.Camera,
  aspect: number,
) => THREE.Camera {
  let held: THREE.Camera | undefined;
  return (source: THREE.Camera, aspect: number): THREE.Camera => {
    updateWorldPlacement(source);
    if (held === undefined || held.constructor !== source.constructor) {
      held = source.clone();
      // What hangs on the source is drawn where the source is.
      held.clear();
    } else held.copy(source, false);
    held.matrix.copy(source.matrixWorld);
    held.matrix.decompose(held.position, held.quaternion, held.scale);
    held.matrixAutoUpdate = false;
    held.matrixWorldAutoUpdate = true;
    held.updateMatrixWorld(true);
    fitCameraAspect(held, aspect);
    return held;
  };
}
