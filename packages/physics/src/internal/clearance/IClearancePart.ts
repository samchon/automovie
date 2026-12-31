import type { IClearanceSolid } from "./IClearanceSolid";

/** What a proof needs of one side of a pair. */
export interface IClearancePart {
  /** Number of its link. */
  readonly link: number;
  /** Its solids, none when the distance is worked out by a function of the places. */
  readonly solids: readonly IClearanceSolid[];
  /** Centre and radius of a ball around everything that is read, in the frame of the link. */
  readonly ball: Float64Array;
  /**
   * Points whose hull, each grown by its radius, holds the solids: four numbers each,
   * in the frame of the link. `null` for a ground, whose face is a plane, and where no
   * such points are known.
   */
  readonly hull: Float64Array | null;
  /** Metres to add to a rigid hull projection. Absent without a certified rigid bound. */
  readonly projectionError?: number;
  /** Greatest distance of these points from the centre of the ball. */
  readonly span: number;
  /**
   * Ends of the axes about which its solids turn without a change of their shape, three
   * numbers each. `null` when one of them has none.
   */
  readonly axes: Float64Array | null;
  /** Whether they lie on the line about which its own link turns, so that this turn moves none of it. */
  readonly spins: boolean;
  /** Whether this part belongs to a measured pair or closed loop (never replaced by `shapes`). */
  readonly measured?: true;
}
