import type { IAutoMovieTransform } from "@automovie/interface";
import * as THREE from "three";

/**
 * Convert the model-rest reading frame into the carrier's rest frame before
 * attaching it. The carrier can already be posed when a new shot is built.
 * Keep the matrix product intact for carriers with nonuniform scale.
 *
 * @returns Whether it could. A carrier of no extent has no way back, and the
 *   graphic then keeps its frame as if the carrier were the model.
 */
export function bindSurfaceGraphicReadingFrame(
  root: THREE.Group,
  carrier: IAutoMovieTransform,
): boolean {
  const frame: THREE.Matrix4 = new THREE.Matrix4().compose(
    new THREE.Vector3(
      carrier.translation.x,
      carrier.translation.y,
      carrier.translation.z,
    ),
    new THREE.Quaternion(
      carrier.rotation.x,
      carrier.rotation.y,
      carrier.rotation.z,
      carrier.rotation.w,
    ),
    new THREE.Vector3(carrier.scale.x, carrier.scale.y, carrier.scale.z),
  );
  if (frame.determinant() === 0) return false;
  root.updateMatrix();
  root.matrix.premultiply(frame.invert());
  root.matrixAutoUpdate = false;
  return true;
}
