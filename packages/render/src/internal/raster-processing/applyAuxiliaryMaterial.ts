import type * as THREE from "three";

import { INSPECTED_SURFACE } from "./INSPECTED_SURFACE";
import type { IInspectedSurface } from "./IInspectedSurface";

/**
 * Borrow a surface for one pass and return its restoration.
 *
 * Three calls the scene's inspection before it collects the draw list. Keep
 * the inspected value available until the pass returns it, even on failure.
 *
 * @param replacement The pass material, or null to leave the whole object out.
 */
export function applyAuxiliaryMaterial(
  object: THREE.Object3D & Pick<THREE.Mesh, "material">,
  replacement: THREE.Mesh["material"] | null,
): () => void {
  const { material }: typeof object = object;
  const mask: number = object.layers.mask;
  // A split surface can also be filtered by a light or medium pass.
  const prior: IInspectedSurface | undefined = INSPECTED_SURFACE.get(object);
  const source: THREE.Mesh["material"] = prior?.source ?? material;
  const drawn: THREE.Mesh["material"] = replacement ?? material;
  INSPECTED_SURFACE.set(object, {
    mask: prior?.mask ?? mask,
    source,
    drawn,
    masked: replacement === null || prior?.masked === true,
    // Only a single source can be inspected. A split can lose just one slot.
    visible: Array.isArray(drawn)
      ? !Array.isArray(source) && drawn.map(
          (part: THREE.Material): THREE.Material | null => part.visible ? part : null,
        )
      : drawn.visible,
  });
  if (replacement === null) object.layers.mask = 0;
  else object.material = replacement;
  return (): void => {
    if (replacement === null) object.layers.mask = mask;
    else object.material = material;
    if (prior === undefined) INSPECTED_SURFACE.delete(object);
    else INSPECTED_SURFACE.set(object, prior);
  };
}
