import * as THREE from "three";

import type { IVertexDeformation } from "./IVertexDeformation";
import { installVertexDeformations } from "./installVertexDeformations";
import { readVertexDeformations } from "./readVertexDeformations";

/**
 * Give a deformed mesh its own shadow projections, which place its vertices as
 * its beauty material does. Three copies the beauty material's alpha, side and
 * clipping onto a custom shadow material before each draw, so each mesh keeps
 * its own pair. A mesh without a deformation keeps three's shared ones.
 *
 * @param own Receives each made material for release with the mesh.
 */
export function castVertexDeformations(
  mesh: THREE.Mesh,
  own: (material: THREE.Material) => void,
): void {
  const deformations: readonly IVertexDeformation[] =
    readVertexDeformations(mesh);
  if (deformations.length === 0) return;
  const depth: THREE.MeshDepthMaterial = new THREE.MeshDepthMaterial();
  own(depth);
  const distance: THREE.MeshDistanceMaterial = new THREE.MeshDistanceMaterial();
  own(distance);
  installVertexDeformations(depth, deformations);
  installVertexDeformations(distance, deformations);
  mesh.customDepthMaterial = depth;
  mesh.customDistanceMaterial = distance;
  for (const deformation of deformations) deformation.bindShadow?.(mesh);
}
