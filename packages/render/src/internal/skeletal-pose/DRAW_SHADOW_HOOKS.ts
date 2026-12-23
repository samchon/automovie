import type * as THREE from "three";

/** The `object.onBeforeShadow` hooks that run draw bindings. */
export const DRAW_SHADOW_HOOKS: WeakSet<THREE.Object3D["onBeforeShadow"]> =
  new WeakSet();
