/** Edges of a sheet that follow each other along a thread. */
export interface ILooseThread {
  /** Whether it runs across the first thread. */
  readonly across: boolean;

  /** Its points in turn, as numbers in the part. A closed one does not name its first point again. */
  readonly points: readonly number[];

  /** Whether an edge leads from the last point back to the first. */
  readonly closed: boolean;

  /** Metres of each edge without strain. */
  readonly lengths: readonly number[];

  /** Square metres that each edge stands for. */
  readonly areas: readonly number[];

  /** The triangles beside each edge that have it along the thread. */
  readonly facets: readonly (readonly number[])[];
}
