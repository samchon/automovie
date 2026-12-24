import type { ILooseEntry } from "./ILooseEntry";
import type { ILooseGlue } from "./ILooseGlue";

/** What the small steps need beside the places, the speeds and the rest shapes. */
export interface ILooseSwept {
  /**
   * The part of the strain that stays, by matter and cell: along the first thread, across it
   * and the shear of a triangle, and the nine numbers by row of the matrix that takes a
   * tetrahedron from its rest shape to the one that it keeps, turned back. A cord keeps its own in its lengths.
   */
  readonly wear: Float64Array;

  /** Half of the matter around each point now, metres. It is less than that of the request where parts began in each other. */
  readonly radii: Float64Array;

  /**
   * Points and solids that were let go and were not apart since, as the number of the point
   * times the count of all solids plus that of the solid.
   */
  readonly freed: ReadonlySet<number>;

  /** What sticks to each other. */
  readonly glues: readonly ILooseGlue[];

  /** Where edges stand in a mesh and have cut to. */
  readonly entries: readonly ILooseEntry[];

  /** Points that were one until a cut parted them. Both sides lie in each other there until they were once apart. */
  readonly lips: readonly (readonly [number, number])[];
}
