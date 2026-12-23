import type * as THREE from "three";

import type { IVertexDeformation } from "./IVertexDeformation";

/**
 * Teach a material every bound deformation.
 *
 * Each install puts its code directly after the chunk it extends, ahead of what
 * was put there before, so installing from the last to the first evaluates them
 * in list order.
 */
export function installVertexDeformations(
  material: THREE.Material,
  deformations: readonly IVertexDeformation[],
): void {
  for (let i: number = deformations.length - 1; i >= 0; --i)
    deformations[i]!.install(material);
}
