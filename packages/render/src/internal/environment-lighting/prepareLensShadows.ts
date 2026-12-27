import * as THREE from "three";

import { isDrawn } from "../three-kinds/isDrawn";
import { isPointLight } from "../three-kinds/isPointLight";
import { isRectAreaLight } from "../three-kinds/isRectAreaLight";
import { isSpotLight } from "../three-kinds/isSpotLight";
import { PANEL_CASTERS } from "./PANEL_CASTERS";
import { shadowPassing } from "./shadowPassing";

/**
 * Lend the first eye's point and spot maps to the other eyes at this instant.
 * A panel moves its caster at each eye. A blended caster dithers its shadow
 * differently at each eye, and a custom hook may do the same.
 *
 * @returns A wrapper for this frame alone. A changed view mask ends reuse.
 */
export function prepareLensShadows(
  scene: THREE.Scene,
  mask: number,
): ((view: THREE.Camera, draw: () => void) => void) | undefined {
  const maps: THREE.LightShadow[] = [];
  let varying: boolean = false;
  scene.traverseVisible((object): void => {
    if (!object.castShadow || varying) return;
    if (isPointLight(object) || isSpotLight(object)) {
      const parent = object.parent;
      if (
        parent && isRectAreaLight(parent) && PANEL_CASTERS.get(parent) === object
      )
        return;
      if (
        (object.layers.mask & mask) && object.shadow.autoUpdate && object.shadow.map
      )
        maps.push(object.shadow);
    } else if (isDrawn(object)) {
      const material = object.material;
      varying = object.onBeforeShadow !== THREE.Object3D.prototype.onBeforeShadow ||
        (Array.isArray(material)
          ? material.some((part) => shadowPassing(part) >= 0)
          : shadowPassing(material) >= 0);
    }
  });
  if (varying || !maps.length) return undefined;
  return (view, draw): void => {
    if (view.layers.mask !== mask) maps.length = 0;
    const held: THREE.LightShadow[] = [];
    try {
      for (const shadow of maps) {
        if (!shadow.autoUpdate || !shadow.map || shadow.needsUpdate) continue;
        shadow.autoUpdate = false;
        held.push(shadow);
      }
      draw();
    } finally {
      for (const shadow of held) shadow.autoUpdate = true;
    }
  };
}
