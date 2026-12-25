/**
 * The influences of every vertex of a skin in one list, for any number of
 * influences in a vertex.
 */
export interface ISkinInfluences {
  /**
   * The first entry of each vertex, and at the end the number of entries.
   * Vertex `v` owns the entries from `firsts[v]` up to `firsts[v + 1]`.
   */
  readonly firsts: Uint32Array;

  /** Each entry's offset in the joint table, the joint times its stride. */
  readonly joints: Int32Array;

  /**
   * Each entry's nonzero weight. A vertex's first entry has its largest
   * weight, the lowest slot of equal ones.
   */
  readonly weights: Float64Array;

  /** The weighted joints, ascending. */
  readonly used: Int32Array;

  /** The joints that some vertex blends with one another, two by two in a row. */
  readonly pairs: Int32Array;

  /** The most entries of one vertex. */
  readonly widest: number;
}
