import type { Window } from "./Window";

/*
 * The footwork's schedule.
 */
/**
 * Cadence, travel and swing clearance tuned for visible stage blocking.
 */
export interface IStageBladeFootworkScheduleProfile {
  /**
   * Two ordered travel windows.
   */
  windows: readonly [Window, Window];

  /**
   * The default length in shares of actor stature.
   */
  travel: number;

  /**
   * The peak clearance of the swing in shares of actor stature.
   */
  lift: number;

  /**
   * Peak spinal flexion in clinical degrees as the foot travels.
   */
  follow: number;

  /**
   * A stage duration in seconds at the reference hip height.
   */
  duration: number;
}
