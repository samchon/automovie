import type { Quaternion } from "three";

/**
 * Shared timing and authored rotation of a prepared visual cue.
 */
export interface IHumanPolygonCueTiming {
  /** The cue's start, in source seconds. */
  at: number;

  /** The cue's duration, in seconds. */
  duration: number;

  /** The cue's authored rotation. */
  rotation: Quaternion;
}
