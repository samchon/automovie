import type * as THREE from "three";

export interface IBuildHumanCartoonFaceResult {
  /**
   * Add once to the polygon head's already posed group.
   */
  object: THREE.Group;

  /**
   * Requested fields outside this cartoon's supported subset.
   */
  unsupported: readonly string[];

  /**
   * Release every created geometry and material.
   */
  dispose: () => void;
}
