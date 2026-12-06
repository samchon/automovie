import type * as THREE from "three";

import { isMeshBasicMaterial } from "../three-kinds/isMeshBasicMaterial";
import { isMeshLambertMaterial } from "../three-kinds/isMeshLambertMaterial";
import { isMeshPhongMaterial } from "../three-kinds/isMeshPhongMaterial";
import { isMeshStandardMaterial } from "../three-kinds/isMeshStandardMaterial";
import { isMeshToonMaterial } from "../three-kinds/isMeshToonMaterial";

/**
 * Instance colors multiply the material's diffuse color in Three.js. General
 * instance palettes are exact overrides, so instance-only materials use white
 * as the neutral multiplier while retaining roughness and other channels.
 */
export function exactPaletteMaterial(
  material: THREE.Material,
  borrowed: boolean,
): THREE.Material {
  // The mesh materials that carry a diffuse `color` are told by their class
  // flags; any other material has no diffuse channel to neutralize.
  const clone: THREE.Material = borrowed ? material.clone() : material;
  if (
    isMeshStandardMaterial(clone) ||
    isMeshBasicMaterial(clone) ||
    isMeshLambertMaterial(clone) ||
    isMeshPhongMaterial(clone) ||
    isMeshToonMaterial(clone)
  )
    clone.color.set(0xffffff);
  return clone;
}
