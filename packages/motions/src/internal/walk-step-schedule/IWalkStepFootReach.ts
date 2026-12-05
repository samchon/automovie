/**
 * The leg and full step a shorter step's push-off is scaled against
 * (`pushed`).
 */
export interface IWalkStepFootReach {
  /**
   * The leg's length, hip to floor, metres.
   */
  leg: number;

  /**
   * The gait's full step at its pace, metres.
   */
  full: number;
}
