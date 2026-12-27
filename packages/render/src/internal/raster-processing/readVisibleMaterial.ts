import type * as THREE from "three";

import type { IInspectedSurface } from "./IInspectedSurface";
import { INSPECTED_SURFACE } from "./INSPECTED_SURFACE";

/** Read the selected surface even while an auxiliary pass borrows it. */
export function readVisibleMaterial(
  mesh: THREE.Mesh,
  camera: THREE.Camera,
): THREE.Material | null {
  const saved: IInspectedSurface | undefined = INSPECTED_SURFACE.get(mesh);
  if (saved !== undefined) {
    const { drawn, visible }: IInspectedSurface = saved;
    if (mesh.material !== drawn || (saved.masked &&
      mesh.layers.mask !== 0))
      return null;
    if (Array.isArray(drawn)) {
      if (typeof visible === "boolean" || drawn.length !== visible.length)
        return null;
      for (let i: number = 0; i < drawn.length; ++i) {
        const part: THREE.Material = drawn[i]!;
        if ((part.visible ? part : null) !== visible[i]) return null;
      }
    } else if (drawn.visible !== visible) return null;
  }
  const mask: number = saved?.masked ? saved.mask : mesh.layers.mask;
  if (!mesh.visible || (mask & camera.layers.mask) === 0) return null;
  const material: THREE.Mesh["material"] = saved?.source ?? mesh.material;
  return !Array.isArray(material) && material.visible ? material : null;
}
