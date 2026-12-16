import type * as THREE from "three";

/**
 * The skin attributes a cached pose read, their versions, and the joint slots
 * some vertex weights.
 */
export interface ISkinPoseSkin {
  /** The joint index attribute (slots 0..3). */
  readonly indices: THREE.BufferAttribute;

  /** Its version when read. */
  readonly indicesVersion: number;

  /** The joint weight attribute (slots 0..3). */
  readonly weights: THREE.BufferAttribute;

  /** Its version when read. */
  readonly weightsVersion: number;

  /** Optional second joint index attribute (slots 4..7, glTF JOINTS_1). */
  readonly indices1: THREE.BufferAttribute | null;

  /** Its version when read, or -1 when absent. */
  readonly indices1Version: number;

  /** Optional second joint weight attribute (slots 4..7, glTF WEIGHTS_1). */
  readonly weights1: THREE.BufferAttribute | null;

  /** Its version when read, or -1 when absent. */
  readonly weights1Version: number;

  /** The weighted joint slots, ascending. */
  readonly used: Int32Array;
}
