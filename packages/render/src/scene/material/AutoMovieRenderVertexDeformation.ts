import type * as THREE from "three";

import { installVertexDeformations } from "../../internal/vertex-deformation/installVertexDeformations";
import { readVertexDeformations } from "../../internal/vertex-deformation/readVertexDeformations";

/** Public operations for the vertex functions that place a drawn mesh. */
export namespace AutoMovieRenderVertexDeformation {
  /**
   * Teach `material` every function that places `mesh`: its sparse morph
   * targets, dual-quaternion or eight-influence skin, formation cycle, prepared
   * track or wind. A pass that swaps the mesh's material calls this for its own
   * material, or it draws the mesh where beauty does not. Call it before the
   * material first compiles, and give meshes with different functions different
   * materials.
   */
  export function inherit(
    material: THREE.Material,
    mesh: THREE.Object3D,
  ): void {
    installVertexDeformations(material, readVertexDeformations(mesh));
  }
}
