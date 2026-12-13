import type * as THREE from "three";

/**
 * The skin attributes a cached pose read, their versions, and the joint slots
 * some vertex weights.
 */
export interface ISkinPoseSkin {
  /** The joint index attribute (slots 0..3). */
  indices: THREE.BufferAttribute;

  /** Its version when read. */
  indicesVersion: number;

  /** The joint weight attribute (slots 0..3). */
  weights: THREE.BufferAttribute;

  /** Its version when read. */
  weightsVersion: number;

  /** Optional second joint index attribute (slots 4..7, glTF JOINTS_1). */
  indices1: THREE.BufferAttribute | null;

  /** Its version when read, or -1 when absent. */
  indices1Version: number;

  /** Optional second joint weight attribute (slots 4..7, glTF WEIGHTS_1). */
  weights1: THREE.BufferAttribute | null;

  /** Its version when read, or -1 when absent. */
  weights1Version: number;

  /** The weighted joint slots, ascending. */
  used: Int32Array;
}
