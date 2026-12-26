/** Stationary mesh branches within reach of one sheet facet. */
export interface ISurfaceFrontier {
  /** Immutable obstacle, shared by the whole request. */
  readonly tree: Float64Array;

  /** Lower bound for all omitted branches, then nine reference coordinates. */
  readonly reference: Float64Array;

  /** Postorder triples of original node and child offsets. Leaves have a complemented node and a triangle mask. */
  readonly branches: Int32Array;

  /** Separation lower bounds by leaf and triangle at the reference pose. */
  readonly lower: Float64Array;

  /** Upper bound on travel since the reference, refreshed before each search. */
  travel: number;

  /** Root offset, or null for an empty frontier. */
  readonly root: number | null;
}
