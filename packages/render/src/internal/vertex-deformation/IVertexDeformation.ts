import type * as THREE from "three";

/**
 * One function that places a mesh's vertices on the GPU.
 *
 * The builder that makes the function binds it to the mesh, and every program
 * that draws the mesh installs the bound list: beauty, its shadow projections,
 * the occlusion prepass and each control picture. No pass names a kind of
 * deformation, so a new one reaches all of them by being bound. It may also cut
 * fragments that the mesh does not cover.
 *
 * Two meshes share a program's material only when they hold the same
 * deformation objects, because the objects carry the uniform values.
 */
export interface IVertexDeformation {
  /** Teach one material this function, replacing an earlier install of it. */
  readonly install: (material: THREE.Material) => void;

  /**
   * Hook the uniforms a shadow draw needs onto the mesh, for a function whose
   * values differ between meshes of one material. Three calls the mesh, not
   * the material, before a shadow draw.
   */
  readonly bindShadow?: (mesh: THREE.Mesh) => void;

  /**
   * Whether the mesh's bounds were grown to hold every place this function can
   * put a vertex, so a reader that cannot follow it may still cull the mesh.
   */
  readonly bounded: boolean;

  /** Optional explicit deformation kind for overlay and carrier classification. */
  readonly kind?: "wind-bend";
}
