/**
 * Where the pieces of a part draw each vertex of its mesh, as linked lists.
 *
 * The drawn vertices of all pieces are numbered one after another.
 */
export interface ISkinCopies {
  /** The first drawn copy of each vertex of the mesh, or -1. */
  readonly first: Int32Array;

  /** The next copy of the same vertex after each drawn one, or -1. */
  readonly next: Int32Array;

  /** The piece of each drawn vertex. */
  readonly piece: Int32Array;

  /** The number of the first drawn vertex of each piece. */
  readonly starts: readonly number[];
}
