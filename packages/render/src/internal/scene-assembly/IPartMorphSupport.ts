/**
 * Per-target bitsets of source vertices represented in a part's fixed template
 * CSR sparse morph layouts, used to reject nonzero out-of-support `morphDeltas`
 * before any mutation occurs (#5154).
 */
export interface IPartMorphSupport {
  /** Bitset (`1` at bit `v`) of source vertices with a CSR position entry. */
  readonly posBits: Uint32Array;

  /**
   * Bitset (`1` at bit `v`) of source vertices with a CSR normal entry, or
   * null when the target carries no CSR normal entries on any piece.
   */
  readonly normBits: Uint32Array | null;
}
