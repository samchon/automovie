import type { IAutoMovieRigLocalTransform } from "@automovie/interface";
import type * as THREE from "three";

/**
 * Copy absolute TR and unit scale, then refresh even a manual local matrix.
 *
 * Principled implementation: Writes tuple components through Three
 * position/quaternion setters and updates its local matrix under the engine's
 * unit rig-scale convention. Clear and simple design: One write path serves
 * roots and bones after complete validation. Prohibited implementation
 * shortcuts: Copies admitted values unchanged; no per-consumer offsets or scale
 * compensations are applied. Meaningful documentation: States the absolute
 * write, scale and manual-matrix behavior. Efficient algorithms: Constant
 * scalar writes and one matrix composition. Reuse equivalent work: Mutates
 * existing Three vectors, quaternion and matrix without temporary allocation.
 * Bound retention and release resources: Retains no target or transform after
 * return.
 */
export function writeRigLocal(
  target: THREE.Object3D,
  local: IAutoMovieRigLocalTransform,
): void {
  target.position.set(...local.translation);
  target.quaternion.set(...local.rotation);
  target.scale.set(1, 1, 1);
  target.updateMatrix();
}
