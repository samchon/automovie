/**
 * The two directions of the same continuous gait clock.
 */
export interface IWalkTempoClock {
  /**
   * Convert film-local seconds to stepping-plan seconds.
   */
  toPlan: (t: number) => number;

  /**
   * Convert stepping-plan seconds to film-local seconds.
   */
  toFilm: (t: number) => number;
}
