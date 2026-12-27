import * as THREE from "three";

import type { ILightKind } from "../light-kinds/ILightKind";
import { readLightKind } from "../light-kinds/readLightKind";
import { listShownObjects } from "../scene-assembly/listShownObjects";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isLight } from "../three-kinds/isLight";
import type { IMediumLight } from "./IMediumLight";
import { readMediumLightShadow } from "./readMediumLightShadow";

/**
 * The scene's lights as the medium's march reads them, in world space, in scene
 * traversal order.
 *
 * Each visible light of a kind that lies somewhere or shines from somewhere
 * becomes one record. Its colour is multiplied by its intensity, so every
 * channel is the photometric quantity that lights surfaces: lux for a
 * directional light, candela for point and spot lights and nits for a panel.
 * Light without a place or direction, such as ambient light, is left out.
 *
 * Shadows are read only while `shadows` is true.
 *
 * @param shown The visible objects of the scene, where the caller lists them.
 */
export function collectMediumLights(
  scene: THREE.Scene,
  shadows: boolean,
  shown: readonly THREE.Object3D[] = listShownObjects(scene),
): IMediumLight[] {
  const lights: IMediumLight[] = [];
  for (const object of shown) {
    if (!isLight(object)) continue;
    const kind: ILightKind | null = readLightKind(object);
    if (kind === null) continue;
    updateWorldPlacement(object);
    lights.push({
      kind,
      values: {
        uColor: new THREE.Vector3(object.color.r, object.color.g, object.color.b)
          .multiplyScalar(object.intensity),
        ...kind.medium.values(object),
      },
      shadow: shadows ? readMediumLightShadow(object, kind) : null,
    });
  }
  return lights;
}
