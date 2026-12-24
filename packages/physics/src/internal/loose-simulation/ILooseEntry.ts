/** A cell in which an edge stands, and where it came in. */
export interface ILooseEntry {
  /** Number of the change that states the edge. */
  readonly statement: number;

  /** Number of the matter. */
  readonly matter: number;

  /** Number of the cell among those of that matter. */
  readonly cell: number;

  /** Where it came in, on the rest shape that the rig declares, metres. */
  readonly place: readonly [number, number, number];
}
