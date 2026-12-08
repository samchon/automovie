import { Material } from "three";

import { hasMaterialDisplacement } from "../displayed-geometry/hasMaterialDisplacement";
import { isShaderMaterial } from "../three-kinds/isShaderMaterial";

/**
 * Shader hooks and vertex displacement can move vertices away from the buffer.
 */
export function keepsVertices(input: Material | Material[]): boolean {
  const materials: Material[] = [input].flat();
  return materials.every(
    (material: Material): boolean =>
      !isShaderMaterial(material) &&
      material.onBeforeCompile === Material.prototype.onBeforeCompile &&
      material.onBeforeRender === Material.prototype.onBeforeRender &&
      !hasMaterialDisplacement(material),
  );
}
