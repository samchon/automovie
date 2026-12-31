import type * as THREE from "three";

/**
 * Whether materials leave the shader in `highp`, whose roundings GLSL ES bounds as those of
 * binary32.
 *
 * A material that asks for less gets a precision that the device chooses, so nothing tells where
 * its vertices are drawn. Three takes the precision of the renderer where a material names none,
 * and `highp` where the renderer names none either.
 */
export function drawsInHighPrecision(
  material: THREE.Material | THREE.Material[],
): boolean {
  const materials: readonly THREE.Material[] = Array.isArray(material)
    ? material
    : [material];
  return materials.every(
    ({ precision }: THREE.Material): boolean =>
      precision === null || precision === "highp",
  );
}
