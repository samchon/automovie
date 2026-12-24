import type { IAutoMovieRenderInspectionPath } from "@automovie/render";
import type * as THREE from "three";

/**
 * The materials an object is drawn with. Of several, those that a group of its
 * geometry uses.
 */
export function listInspectorMaterials(
  object: IAutoMovieRenderInspectionPath["object"],
): THREE.Material[] {
  const { material, geometry }: typeof object = object;
  if (!Array.isArray(material)) return [material];
  const used: Set<number | undefined> = new Set(
    geometry.groups.map(
      ({ materialIndex }): number | undefined => materialIndex,
    ),
  );
  return material.filter((_: THREE.Material, index: number): boolean =>
    used.has(index),
  );
}
