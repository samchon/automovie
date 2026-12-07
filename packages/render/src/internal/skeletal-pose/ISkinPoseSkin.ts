import type * as THREE from "three";

/**
 * The skin attributes a cached pose read, their versions, and the joint slots
 * some vertex weights.
 */
export interface ISkinPoseSkin {
  /** The joint index attribute. */
  indices: THREE.BufferAttribute;

  /** Its version when read. */
  indicesVersion: number;

  /** The joint weight attribute. */
  weights: THREE.BufferAttribute;

  /** Its version when read. */
  weightsVersion: number;

  /** The weighted joint slots, ascending. */
  used: Int32Array;
}
