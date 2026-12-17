import type * as THREE from "three";

/**
 * A pressed ground drawn as a mesh.
 *
 * `AutoMovieRenderGroundImprint.prepare` returns it. The caller mounts `mesh`
 * and owns it until `dispose`.
 */
export interface IAutoMovieRenderGroundImprintObject {
  /** The ground surface over the drawn rectangle, in world coordinates. */
  mesh: THREE.Mesh;

  /**
   * Show the ground at film `seconds`, with every print that has started by
   * then. The surface changes only when a print starts, so a second with the
   * same prints as the last one drawn writes nothing.
   *
   * @returns The number of prints shown.
   */
  apply(seconds: number): number;

  /** Detach the mesh and release its geometry; idempotent. */
  dispose(): void;
}
