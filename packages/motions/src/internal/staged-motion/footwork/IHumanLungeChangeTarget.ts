/**
 * One hand's target at a second.
 */
export interface IHumanLungeChangeTarget {
  /**
   * 1 on the line, 0 on the whip's aim, between while moving from one to the
   * other.
   */
  line: number;

  /**
   * Metres along the line toward the horse.
   */
  along: number;
}
