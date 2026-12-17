import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkFootEnd } from "./IWalkFootEnd";
import type { ISwingRates } from "./i-walk-foot-swing/ISwingRates";

/**
 * The fixed inputs of a swing between the stance it left and the stance it
 * lands in.
 */
export interface IWalkFootSwing {
  /**
   * The stance's end the foot leaves.
   */
  from: IWalkFootEnd;

  /**
   * The ankle's velocity as it leaves, world metres per second.
   */
  velocity: IAutoMovieVector3;

  /**
   * The rates its pitch and its toes leave with, degrees per second, carried
   * over the first half of the swing by the engine's `carriedRate`; none when
   * absent.
   */
  rates?: ISwingRates;

  /**
   * The stance's start the foot lands on.
   */
  to: IWalkFootEnd;

  /**
   * The second the swing ends at, from its start.
   */
  end: number;

  /**
   * The mid-swing lift, hip heights.
   */
  lift: number;

  /**
   * The least clearance of the toe and heel at mid-swing, metres; `CLEARANCE`
   * when absent.
   */
  clearance?: number;

  /** Vertical clearance of the sole from its terrain while preparing a swing. */
  clearanceAt?: (
    foot: IAutoMovieMotionHumanFoot.IPlacement,
    toes: number,
  ) => number;

  /**
   * How far the ankle bows out horizontally at the middle of its travel,
   * world metres, on the lift's raised-cosine profile over the travel's
   * progress: a swing passing a stance foot on a curve keeps its width
   * (`walkSwing`); none when absent.
   */
  bow?: IAutoMovieVector3;

  /**
   * Whether the leg is kept straight (`STIFF`, `LEVEL`); false when absent.
   */
  stiff?: boolean;

  /**
   * Whether horizontal travel ends before touchdown. An explicitly settling
   * heel-first swing retains a downward impact speed, unless impact is
   * false.
   */
  settles?: boolean;

  /**
   * Whether a settling heel-first swing strikes with the walking heel's
   * finite impact speed (Baines, Schwab and van Soest 2018); true when
   * absent. A running swing's lift is five times a walk's, and the same
   * quadratic descent from its apex would drive the heel into the floor at
   * some 3 m/s, so a run's closing swing sets down at rest instead.
   */
  impact?: boolean;

  /** An interrupted swing already in the air has no departing sole anchor. */
  airborne?: boolean;

  /** A running flight opens the knee past the supporting thigh. */
  flight?: boolean;
}
