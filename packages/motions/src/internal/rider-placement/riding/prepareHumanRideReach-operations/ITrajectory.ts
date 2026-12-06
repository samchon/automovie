/**
 * One hand's trajectory: when it sets off and how long it takes, seconds.
 */
export interface ITrajectory {
  /**
   * Seconds into the ride the hand sets off.
   */
  start: number;

  /**
   * The length of the hand's trajectory to its grip, seconds.
   */
  span: number;
}
