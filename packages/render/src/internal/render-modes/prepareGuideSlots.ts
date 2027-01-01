import * as THREE from "three";

import { applyGuideCoverage } from "../material-textures/applyGuideCoverage";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { identifyVertexDeformations } from "../vertex-deformation/identifyVertexDeformations";
import { installVertexDeformations } from "../vertex-deformation/installVertexDeformations";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";

/**
 * Share flat palette slots within one pass. Opaque slots share by
 * colour, deformation, visibility, side and depth offset. Cutouts also depend on the exact
 * borrowed source binding. Register ownership before installing any patches.
 */
export function prepareGuideSlots<Color extends string | number>(
  created: THREE.Material[],
  make: (color: Color) => THREE.Material,
): (mesh: THREE.Mesh, color: Color) => THREE.Material | THREE.Material[] {
  const materials: Map<string, THREE.Material> = new Map();
  const deformationIds: Map<IVertexDeformation, number> = new Map();
  return (
    mesh: THREE.Mesh,
    color: Color,
  ): THREE.Material | THREE.Material[] => {
    const deformations: readonly IVertexDeformation[] =
      readVertexDeformations(mesh);
    const identity: string = identifyVertexDeformations(
      deformations,
      deformationIds,
    );
    function slot(source: THREE.Material): THREE.Material {
      const coverage: string = source.alphaTest > 0
        ? String(source.id)
        : `${source.side}:${source.visible}:${source.polygonOffset}:${source.polygonOffsetFactor}:${source.polygonOffsetUnits}`;
      const key: string = `${identity}:${color}:${coverage}`;
      const cached: THREE.Material | undefined = materials.get(key);
      if (cached !== undefined) return cached;
      const material: THREE.Material = make(color);
      created.push(material);
      applyGuideCoverage(source, material);
      installVertexDeformations(material, deformations);
      materials.set(key, material);
      return material;
    }
    return Array.isArray(mesh.material)
      ? mesh.material.map(slot)
      : slot(mesh.material);
  };
}
