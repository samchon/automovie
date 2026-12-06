import type * as THREE from "three";

import type { IInspectorTransition } from "./IInspectorTransition";

/**
 * Draw the transition's overlay over the composite through `camera`, without
 * clearing, when a compositor paints the picture.
 */
export function overInspectorTransition(
  transition: IInspectorTransition,
  camera: THREE.Camera,
): void {
  if (transition.compositor !== null)
    transition.displays.over(transition.compositor, camera);
}
