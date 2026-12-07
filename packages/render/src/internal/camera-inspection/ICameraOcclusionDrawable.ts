import * as THREE from "three";

import type { ICameraOcclusionDrawRange } from "./ICameraOcclusionDrawRange";

/**
 * Borrowed drawable state and its admitted semantic membership.
 */
export interface ICameraOcclusionDrawable {
  /**
   * Original ordinary rigid mesh.
   */
  mesh: THREE.Mesh;

  /**
   * Original unswapped material.
   */
  material: THREE.Material;

  /**
   * Original layer mask, including all non-camera layers.
   */
  layers: number;

  /**
   * Membership in the exact source semantic identity.
   */
  required: boolean;

  /**
   * Projected interval of the enclosing world box.
   */
  range: ICameraOcclusionDrawRange;
}
