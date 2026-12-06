import type { ISurfaceGlideTrajectory } from "./ISurfaceGlideTrajectory";

/**
 * The admitted clock and its preparation for an entering speed.
 */
export interface ISurfaceGlideClock {
  /**
   * The action's end, seconds from its start.
   */
  end: number;

  /**
   * Nominal speed, metres per second.
   */
  speed: number;

  /**
   * Time used to acquire nominal speed, seconds.
   */
  acquire: number;

  /**
   * Final braking span, seconds. Zero without a stop.
   */
  braking: number;

  /**
   * Prepare the clock's integrated distance from the entering speed.
   */
  prepare(enteredSpeed: number): ISurfaceGlideTrajectory;
}
