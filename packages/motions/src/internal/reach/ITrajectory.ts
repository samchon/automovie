import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import type { HumanReachTrajectoryRead } from "../reach-placement/HumanReachTrajectoryRead";
import type { ITraced } from "./ITraced";
import type { ITrajectoryKey } from "./ITrajectoryKey";

/**
 * A limb's goal trajectory over the action and the four instants of its weight:
 * leaving the entry (`start`), on the trajectory (`ready`), leaving it (`relax`)
 * and back on the entry (`end`, absent for a limb that stays).
 */
export interface ITrajectory {
  read: HumanReachTrajectoryRead;
  start: number;
  ready: number;
  relax: number;
  end?: number;

  /**
   * The instants its goal is keyed at, from `ready` to `relax` in clock
   * order: a stop where the effector rests, a pass where it moves through.
   */
  keys: readonly ITrajectoryKey[];
  followsPath?: boolean;

  /** Exact stage keys whose wrist placement comes from the contact fit. */
  contactKeys?: ReadonlySet<number>;
  fixedWristKeys?: ReadonlySet<number>;
  /** Other arms driven by the base at the outgoing sample second. */
  placedAt?: (time: number) => readonly AutoMovieHumanSide[];

  /**
   * The progress of the move from the entry onto the trajectory; minimum-jerk
   * when absent.
   */
  rise?: (ratio: number) => number;

  /**
   * The events the trajectory's strokes emit, in seconds since the action's
   * start; none when absent.
   */
  events?: readonly IAutoMovieMotionEvent[];

  /**
   * The contact windows the trajectory's traced paths open on a surface; none
   * when absent.
   */
  contacts?: readonly IAutoMovieMotionHumanContactWindow[];

  /**
   * The trajectory's traced paths, each judged for reach at prepare.
   */
  traces?: readonly ITraced[];
}
