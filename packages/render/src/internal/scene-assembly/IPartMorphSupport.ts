/**
 * Source vertices of a part that one morph target moves, as bitsets: the ones
 * its drawn layouts have an entry for, or the ones that an update adds.
 */
export interface IPartMorphSupport {
  /** Bitset (`1` at bit `v`) of source vertices with a position entry. */
  readonly posBits: Uint32Array;

  /** Bitset (`1` at bit `v`) of source vertices with a normal entry. */
  readonly normBits: Uint32Array;
}
