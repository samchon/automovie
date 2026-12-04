/**
 * Distance and shape weights at one action second.
 */
export interface ISurfaceGlideSample {
  /**
   * Integrated displacement, metres.
   */
  distance: number;

  /**
   * Progress through the acquisition, held at its ends.
   */
  acquired: number;

  /**
   * Progress through braking, held at its ends.
   */
  braked: number;
}
