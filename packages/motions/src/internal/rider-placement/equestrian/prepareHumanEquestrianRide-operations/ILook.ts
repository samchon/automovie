import type { LookDirection } from "./LookDirection";

/**
 * The centred over-shoulder film beat on the ride's clock.
 */
export interface ILook {
  /**
   * Local seconds of greatest turn.
   */
  peak: number;
  /**
   * Half the turn's duration, seconds.
   */
  half: number;
  /**
   * Left is positive about the rider's up axis.
   */
  direction: LookDirection;
}
