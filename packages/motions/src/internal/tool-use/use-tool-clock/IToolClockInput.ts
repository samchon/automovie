import type {
  IAutoMovieMotionHumanToolWork,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import type { IHumanToolWork } from "../IHumanToolWork";

/** Prepared inputs for approach, work cycles and recovery. */
export interface IToolClockInput {
  /**
   * The work's kind.
   */
  kind: IAutoMovieMotionHumanToolWork.Kind;

  /**
   * The work at its point, whose radius a stir circles.
   */
  work: IHumanToolWork;

  /**
   * The reach's and the return's movement time, seconds.
   */
  travel: number;

  /** Minimum seconds per cycle after applying the requested tempo. */
  minimumPeriod?: number;

  /**
   * The cycles worked.
   */
  cycles: number;

  /**
   * The manner's modifiers.
   */
  modifiers: IAutoMovieMotionManner.IModifiers;
}
