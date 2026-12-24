import type { ISupportContact } from "./ISupportContact";

/** The bearings of a body and how exactly their region is needed. */
export interface ISupportRegionProps {
  /** In any order. Without one, nothing balances. */
  readonly contacts: readonly ISupportContact[];

  /**
   * Mass of the body, kilograms. It matters only beside a finite pull.
   *
   * @exclusiveMinimum 0
   */
  readonly mass: number;

  /**
   * Greatest distance, metres, by which a balanced place may lie beyond a
   * published edge. Round friction cones bound the region by curves, which end
   * as chords this close. Straight sides are published as they are. Along an
   * opening with a curved rim the distance grows by this much for each extent of
   * the contacts, because no edge can stay close to such a rim without an end.
   *
   * @exclusiveMinimum 0
   */
  readonly tolerance: number;
}
