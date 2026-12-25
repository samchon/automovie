import * as THREE from "three";

import { DualQuaternionSkeleton } from "../skeletal-pose/DualQuaternionSkeleton";

/**
 * The skeleton a skin's joints bind, one slot per joint.
 *
 * A dual quaternion blend takes a {@link DualQuaternionSkeleton}, which hands the
 * shader each joint's rotation apart from its place.
 *
 * @param bones The nodes of the joints, in skin joint order.
 * @param dualQuaternion Whether the skin blends dual quaternions.
 */
export function buildSkinSkeleton(
  bones: readonly THREE.Bone[],
  dualQuaternion: boolean,
): THREE.Skeleton {
  return dualQuaternion
    ? new DualQuaternionSkeleton([...bones])
    : new THREE.Skeleton([...bones]);
}
