/**
 * An impulse already placed on the window's grid.
 */
export interface IImpulse {
  /**
   * The step whose opening boundary it lands on, 1 to the window's interval
   * count.
   */
  step: number;

  /**
   * The struck performer.
   */
  body: string;

  /**
   * The struck profile segment.
   */
  bone: string;
}
