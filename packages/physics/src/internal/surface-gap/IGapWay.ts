import type { AutoMoviePhysicsSurfaceGap } from "../../services/AutoMoviePhysicsSurfaceGap";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import type { IGapSweep } from "./IGapSweep";
import type { IGapTurn } from "./IGapTurn";

/**
 * A surface on its way, with what the proofs of all of its pairs share. Each of it is worked out
 * when a proof first asks for it.
 */
export interface IGapWay extends AutoMoviePhysicsSurfaceGap.IWay {
  /** The surface at the beginning and at the end. */
  readonly slots: readonly [ICrossingSlot, ICrossingSlot];

  /** Whether it stands in its frame as its shape was stated, at both ends. */
  readonly unbent: boolean;

  /** Rounding alone at the less certain endpoint, excluding the stated error. */
  readonly rounding: number;

  /** The motion of its box, or `null` where no even turn leads from one end to the other. */
  readonly turn: () => IGapTurn | null;

  /** The same turn in reverse, prepared only if the forward walk leaves an interval. */
  readonly reverse: () => IGapTurn | null;

  /**
   * Metres by which a point leaves the straight line between its two places.
   *
   * It is the stated straying where one is given, otherwise the height of the arc of the turn, or
   * `null` where no even turn leads from one end to the other.
   */
  readonly arc: () => number | null;

  /**
   * Metres by which a point leaves the motion that `turn` states.
   *
   * It is 0 without a stated straying. With one, the turn itself leaves the straight line by its
   * arc, so both distances add up.
   */
  readonly stray: () => number | null;

  /** Its triangles at both ends. */
  readonly sweep: () => IGapSweep;
}
