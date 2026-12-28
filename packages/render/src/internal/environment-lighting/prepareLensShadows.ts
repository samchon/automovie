import * as THREE from "three";

import { isDrawn } from "../three-kinds/isDrawn";
import { isPointLight } from "../three-kinds/isPointLight";
import { isRectAreaLight } from "../three-kinds/isRectAreaLight";
import { isSpotLight } from "../three-kinds/isSpotLight";
import { FittedSunShadow } from "./FittedSunShadow";
import { PANEL_CASTERS } from "./PANEL_CASTERS";
import { readShadowExtents } from "./readShadowExtents";
import { shadowPassing } from "./shadowPassing";

/**
 * Lend the first eye's point and spot maps to the other eyes at this instant.
 * A panel moves its caster at each eye. A blended caster dithers its shadow
 * differently at each eye, and a custom hook may do the same. A sun without bounds
 * draws its maps at each eye from bounds of the scene that are read once.
 *
 * @returns A wrapper for this frame alone. A changed view mask ends reuse of the maps.
 */
export function prepareLensShadows(
  scene: THREE.Scene,
  mask: number,
): ((view: THREE.Camera, draw: () => void) => void) | undefined {
  const maps: THREE.LightShadow[] = [];
  const suns: [shadow: FittedSunShadow, extents: NonNullable<FittedSunShadow["held"]>][] = [];
  let worldExtents: ReturnType<typeof readShadowExtents> | undefined;
  let varying: boolean = false;
  scene.traverseVisible((object): void => {
    if (!object.castShadow) return;
    const { shadow }: Partial<THREE.DirectionalLight> = object as Partial<THREE.DirectionalLight>;
    if (shadow instanceof FittedSunShadow) {
      if (worldExtents === undefined) worldExtents = readShadowExtents(scene);
      suns.push([
        shadow,
        shadow.measureFrom(object as THREE.DirectionalLight, worldExtents),
      ]);
    }
    else if (varying) return;
    else if (isPointLight(object) || isSpotLight(object)) {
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
  if (varying) maps.length = 0;
  if (!maps.length && !suns.length) return undefined;
  return (view, draw): void => {
    if (view.layers.mask !== mask) maps.length = 0;
    const held: THREE.LightShadow[] = [];
    try {
      for (const [shadow, extents] of suns) shadow.held = extents;
      for (const shadow of maps) {
        if (!shadow.autoUpdate || !shadow.map || shadow.needsUpdate) continue;
        shadow.autoUpdate = false;
        held.push(shadow);
      }
      draw();
    } finally {
      for (const shadow of held) shadow.autoUpdate = true;
      for (const [shadow] of suns) shadow.held = null;
    }
  };
}
