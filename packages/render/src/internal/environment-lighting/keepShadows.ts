import type * as THREE from "three";

import { FittedSunShadow } from "./FittedSunShadow";

/**
 * Keep the shadow maps of the last drawing for further views of the same instant.
 *
 * A map shows its casters from the light, so it serves every camera. Only the maps of a
 * sun without bounds are fitted to each camera, and are drawn again. A map that was
 * asked for and not yet drawn is still drawn once.
 *
 * @returns A function that lets every map be drawn as before.
 */
export function keepShadows(scene: THREE.Object3D): () => void {
  const kept: THREE.LightShadow[] = [];
  scene.traverseVisible((object: THREE.Object3D): void => {
    const { shadow, castShadow }: Partial<THREE.DirectionalLight> = object as Partial<THREE.DirectionalLight>;
    if (
      !shadow || !castShadow || !shadow.autoUpdate || shadow instanceof FittedSunShadow
    )
      return;
    shadow.autoUpdate = false;
    kept.push(shadow);
  });
  return (): void => {
    for (const shadow of kept) shadow.autoUpdate = true;
  };
}
