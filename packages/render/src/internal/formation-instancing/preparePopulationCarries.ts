import type { IAutoMovieFilmView } from "@automovie/interface";
import * as THREE from "three";

/**
 * Prepare, for each slot that something carries, the motion of its carrier in the
 * group of the population. The carriers move in the frame that holds the group, so
 * each motion is taken through the place of the group once and its slots share it.
 */
export function preparePopulationCarries(
  root: THREE.Object3D,
  carried: readonly IAutoMovieFilmView.ICarried[],
): ReadonlyMap<number, THREE.Matrix4> {
  root.updateMatrix();
  const inverse: THREE.Matrix4 = root.matrix.clone().invert();
  const unit: THREE.Vector3 = new THREE.Vector3(1, 1, 1);
  const carries: Map<number, THREE.Matrix4> = new Map();
  for (const { slots, delta } of carried) {
    const carry: THREE.Matrix4 = new THREE.Matrix4()
      .compose(
        new THREE.Vector3().copy(delta.position),
        new THREE.Quaternion().copy(delta.rotation),
        unit,
      )
      .premultiply(inverse)
      .multiply(root.matrix);
    for (const slot of slots) carries.set(slot, carry);
  }
  return carries;
}
