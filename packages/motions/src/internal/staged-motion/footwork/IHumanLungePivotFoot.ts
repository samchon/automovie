/**
 * A foot's heading and swing at a second.
 */
export interface IHumanLungePivotFoot {
  /**
   * The foot's heading, degrees.
   */
  heading: number;

  /**
   * The swing's share while the foot is in the air; absent while it stands.
   */
  swing?: number;
}
