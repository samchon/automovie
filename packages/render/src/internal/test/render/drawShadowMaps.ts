import type * as THREE from "three";

/**
 * Draw the shadow maps that a renderer of three.js would draw for one picture, and
 * count them by shadow.
 *
 * The rules are those of `WebGLShadowMap.render`: the policy of the renderer first, then
 * that of each casting light the camera's layers show, and a fit to the camera.
 */
export function drawShadowMaps(
  policy: { autoUpdate: boolean; needsUpdate?: boolean },
  scene: THREE.Object3D,
  camera: THREE.Camera,
  counts: Map<THREE.LightShadow, number>,
): void {
  if (!policy.autoUpdate && policy.needsUpdate !== true) return;
  scene.traverseVisible((object: THREE.Object3D): void => {
    const { castShadow, shadow, layers }: THREE.DirectionalLight = object as THREE.DirectionalLight;
    if (!shadow || !castShadow || !layers.test(camera.layers)) return;
    if (!shadow.autoUpdate && !shadow.needsUpdate) return;
    // The renderer hands over its camera, which the declaration leaves out.
    const fitted: {
      updateMatrices(light: THREE.Light, view: THREE.Camera): void;
    } = shadow;
    fitted.updateMatrices(object as THREE.DirectionalLight, camera);
    shadow.needsUpdate = false;
    counts.set(shadow, (counts.get(shadow) ?? 0) + 1);
  });
  policy.needsUpdate = false;
}
