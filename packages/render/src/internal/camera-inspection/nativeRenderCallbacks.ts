import * as THREE from "three";

/**
 * Checks the native callbacks that could otherwise change either mask draw.
 */
export function nativeRenderCallbacks(object: THREE.Object3D): boolean {
  return (
    object.onBeforeRender === THREE.Object3D.prototype.onBeforeRender &&
    object.onAfterRender === THREE.Object3D.prototype.onAfterRender
  );
}
