/** A convex body among the surfaces beside a cloth, as a run of their vertices. */
export interface IGarmentBodySpan {
  /** Its first vertex among those of all surfaces. */
  readonly from: number;
  /** Triples of its own vertices, counterclockwise seen from outside. */
  readonly indices: readonly number[];
  /** Number of its vertices. */
  readonly count: number;
}
