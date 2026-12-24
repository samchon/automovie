/** A place at which an edge goes over a side of a mesh or one of its ends goes through a triangle. */
export interface ILooseCrossing {
  /** When it happens, as a share of the step. */
  readonly share: number;

  /** The cells that the edge enters or leaves there. */
  readonly cells: readonly number[];

  /** Where on the rest shape of the rig, metres. */
  readonly rest: readonly number[];

  /** Where in the world, metres. */
  readonly place: readonly number[];
}
