import type * as THREE from "three";

import type { ILightKind } from "../light-kinds/ILightKind";
import { readLightKind } from "../light-kinds/readLightKind";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { isLight } from "../three-kinds/isLight";

/**
 * Release every shadow map the lights of a scene hold and have the next draw
 * make them again, after the filter of the shadows changed or before the
 * renderer goes.
 *
 * PCF and VSM keep different textures. Three replaces those of the lights it
 * draws, but it remembers the last filter of the renderer and not of a light,
 * so a light that was hidden or stood in another scene at the change would keep
 * the wrong ones. Hidden lights are included for that reason.
 *
 * Every target and depth texture is released once, and each is tried though
 * another fails. No light holds one afterwards.
 *
 * @throws When the renderer draws into one of them, before anything changes.
 * @reference three.js r187, src/renderers/webgl/WebGLShadowMap.js: the maps of a light are remade when the renderer's filter changes; https://github.com/mrdoob/three.js
 */
export function resetSceneShadowTargets(
  scene: THREE.Scene,
  renderer: Pick<THREE.WebGLRenderer, "getRenderTarget">,
): void {
  const resources: Set<THREE.RenderTarget | THREE.Texture> = new Set();
  const shadows: ILightKind.Caster["shadow"][] = [];
  scene.traverse((object: THREE.Object3D): void => {
    if (!isLight(object)) return;
    const shadow: ILightKind.Caster["shadow"] | undefined =
      readLightKind(object)?.caster(object)?.shadow;
    if (shadow === undefined) return;
    shadows.push(shadow);
    for (const target of [shadow.map, shadow.mapPass])
      if (target !== null) {
        if (target.depthTexture !== null) resources.add(target.depthTexture);
        resources.add(target);
      }
  });
  const destination: ReturnType<THREE.WebGLRenderer["getRenderTarget"]> =
    renderer.getRenderTarget();
  if (
    destination !== null &&
    (resources.has(destination) ||
      (destination.depthTexture !== null &&
        resources.has(destination.depthTexture)))
  )
    throw new Error(
      "Cannot retire shadow attachments borrowed by the caller's current render destination.",
    );
  for (const shadow of shadows) {
    shadow.map = null;
    shadow.mapPass = null;
    shadow.needsUpdate = true;
  }
  restoreRenderModeState(
    [...resources].map(
      (resource: THREE.RenderTarget | THREE.Texture): (() => void) =>
        (): void => {
          resource.dispose();
        },
    ),
  );
}
