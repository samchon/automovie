import type * as THREE from "three";

import { FittedSunShadow } from "./FittedSunShadow";
import { readShadowExtents } from "./readShadowExtents";

/**
 * Keep the shadow maps of the last drawing for further views of the same instant.
 *
 * A map shows its casters from the light, and a blended caster is dithered by the
 * sample of the frame, so a map serves every camera of the same layers. Only the maps
 * of a sun without bounds are fitted to each camera and are drawn again, from bounds of
 * the scene that are read once for all of them. A map that was asked for and not yet
 * drawn is still drawn once.
 *
 * @returns A function that lets every map be drawn as before.
 */
export function keepShadows(scene: THREE.Object3D): () => void {
  const kept: THREE.LightShadow[] = [];
  const fitted: FittedSunShadow[] = [];
  let worldExtents: ReturnType<typeof readShadowExtents> | undefined;
  scene.traverseVisible((object: THREE.Object3D): void => {
    const { shadow, castShadow }: Partial<THREE.DirectionalLight> = object as Partial<THREE.DirectionalLight>;
    if (!shadow || !castShadow || !shadow.autoUpdate) return;
    if (shadow instanceof FittedSunShadow) {
      if (shadow.held !== null) return;
      if (worldExtents === undefined) worldExtents = readShadowExtents(scene);
      shadow.held = shadow.measureFrom(
        object as THREE.DirectionalLight,
        worldExtents,
      );
      fitted.push(shadow);
      return;
    }
    shadow.autoUpdate = false;
    kept.push(shadow);
  });
  return (): void => {
    for (const shadow of kept) shadow.autoUpdate = true;
    for (const shadow of fitted) shadow.held = null;
  };
}
