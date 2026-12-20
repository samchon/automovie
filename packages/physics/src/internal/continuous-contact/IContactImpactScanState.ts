/**
 * How far a scan has read.
 */
export interface IContactImpactScanState {
  /**
   * The grid step the next `advance` reads, 1 or more; Infinity once the scan
   * has ended (a contact found, the live window passed, or no window at
   * all).
   */
  next: number;

  /**
   * The time of the step before the next one: the latest time the scan has
   * found clear or left unread.
   */
  previous: number;

  /**
   * The gap read at `previous`: clear, since the scan went on.
   */
  cleared: number | undefined;

  /**
   * The clear time the last clear read certified ahead of it, 0 where a
   * party it measured has no bound.
   */
  continuing: number;

  /**
   * The time each body's initial contact has ended by, by the body's place:
   * null where it meets nothing more.
   */
  departures: readonly (number | null | undefined)[];

  /**
   * Each body's own advancement, by the body's place: the time before which
   * the two bounds together leave its gap clear at every grid time, from the
   * grid time it was last read. A body whose bound has not run out is not read
   * on a grid step, so where one body cannot be bound the others still are read
   * only as their gaps could close.
   */
  ahead: readonly (number | undefined)[];
}
