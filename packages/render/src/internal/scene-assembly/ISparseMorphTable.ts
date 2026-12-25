import type * as THREE from "three";

/**
 * One channel of a sparse morph layout: for each vertex the entries of the
 * targets that move it, one after another in the order of the targets.
 */
export interface ISparseMorphTable<Entries extends Float32Array | Uint16Array> {
  /** Where the entries of each vertex begin, with the end of the last one after them. The rest of the texture is zero. */
  readonly offsets: Uint32Array;
  /** Dimensions `(width, height, layers)` of the texture of `offsets`. */
  readonly offsetSize: THREE.Vector3Tuple;
  /** Four numbers for each entry: the delta, then the target. */
  readonly entries: Entries;
  /** Entries in use. */
  readonly entryCount: number;
  /** Dimensions `(width, height, layers)` of the texture of `entries`. */
  readonly entrySize: THREE.Vector3Tuple;
}
