import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IToolGripPose } from "../IToolGripPose";

/** Inputs prepared for a periodic grip and bend target. */
export interface IToolTargetInput {
  /**
   * The work's hand at a ratio, 0 at a contact and periodic in 1, its free
   * excursion scaled by an amplitude.
   */
  cycle: (
    ratio: number,
    amplitude?: number,
  ) => IToolGripPose;

  /**
   * The stroke amplitude at a second of the work, 1 at its two ends.
   */
  amplitude: (t: number) => number;

  /**
   * Seconds at which the work begins.
   */
  ready: number;

  /**
   * Seconds at which the recovery begins.
   */
  recover: number;

  /**
   * The hand at the cycle's half phase, held outside the work.
   */
  edge: ReturnType<IToolTargetInput["cycle"]>;

  /**
   * The work's phase at an action second, held at its edge outside the work.
   */
  phaseAt: (t: number) => number;

  /** The same quarter-phase elbows used to time the cycle. */
  bends: readonly IAutoMovieVector3[];
}
