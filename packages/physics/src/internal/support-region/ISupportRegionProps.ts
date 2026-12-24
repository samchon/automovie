import type { ISupportContact } from "./ISupportContact";

/** What bears a load and how exactly its region is needed. */
export interface ISupportRegionProps {
  /** In any order. Without one, nothing is borne. */
  readonly contacts: readonly ISupportContact[];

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
