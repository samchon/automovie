import type * as THREE from "three";

/**
 * The `material.onBeforeRender` hooks that only run draw bindings, so that a
 * reader which refuses unknown hooks still admits them.
 */
export const DRAW_BINDING_HOOKS: WeakSet<THREE.Material["onBeforeRender"]> =
  new WeakSet();
