import type * as THREE from "three";

import { isMaterial } from "../../three-kinds/isMaterial";

/** The one material an object draws with, refusing a material list. */
export function singleMaterial(
  material: THREE.Material | THREE.Material[],
): THREE.Material {
  if (!isMaterial(material))
    throw new Error("Expected one material, not a material list");
  return material;
}
