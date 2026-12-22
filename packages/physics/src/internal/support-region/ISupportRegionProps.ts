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
   * as chords this close. Straight sides are published as they are.
   *
   * @exclusiveMinimum 0
   */
  readonly tolerance: number;
}
