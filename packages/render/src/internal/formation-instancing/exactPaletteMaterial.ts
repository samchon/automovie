import type * as THREE from "three";

import { ABSORBING_CHANNEL_PATCH } from "../material-textures/ABSORBING_CHANNEL_PATCH";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { isMeshBasicMaterial } from "../three-kinds/isMeshBasicMaterial";
import { isMeshLambertMaterial } from "../three-kinds/isMeshLambertMaterial";
import { isMeshPhongMaterial } from "../three-kinds/isMeshPhongMaterial";
import { isMeshStandardMaterial } from "../three-kinds/isMeshStandardMaterial";
import { isMeshToonMaterial } from "../three-kinds/isMeshToonMaterial";

/**
 * Instance colors multiply the material's diffuse color in Three.js. General
 * instance palettes are exact overrides, so instance-only materials use white
 * as the neutral multiplier while retaining roughness and other channels. A
 * tint set's palette multiplies the material's own color, which then stays.
 *
 * @param tint Whether the set's palette is a tint (`variation.tint`).
 */
export function exactPaletteMaterial(
  material: THREE.Material,
  borrowed: boolean,
  tint: boolean = false,
): THREE.Material {
  // The mesh materials that carry a diffuse `color` are told by their class
  // flags; any other material has no diffuse channel to neutralize.
  const clone: THREE.Material = borrowed ? material.clone() : material;
  // Material.copy leaves compile hooks behind. Restore the volume law without
  // transferring arbitrary callbacks from the borrowed prototype.
  if (
    borrowed &&
    readMaterialShaderPatches(material).includes(ABSORBING_CHANNEL_PATCH)
  )
    addRenderShaderPatch(clone, ABSORBING_CHANNEL_PATCH);
  if (
    !tint &&
    (isMeshStandardMaterial(clone) ||
    isMeshBasicMaterial(clone) ||
    isMeshLambertMaterial(clone) ||
    isMeshPhongMaterial(clone) ||
      isMeshToonMaterial(clone))
  )
    clone.color.set(0xffffff);
  return clone;
}
