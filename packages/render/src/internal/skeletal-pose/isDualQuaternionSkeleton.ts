import type * as THREE from "three";

import type { DualQuaternionSkeleton } from "./DualQuaternionSkeleton";

/** Whether a skeleton is laid out for the dual quaternion shader. */
export function isDualQuaternionSkeleton(
  skeleton: THREE.Skeleton,
): skeleton is DualQuaternionSkeleton {
  return (
    (skeleton as Partial<Pick<DualQuaternionSkeleton, "isDualQuaternionSkeleton">>)
      .isDualQuaternionSkeleton === true
  );
}
