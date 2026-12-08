import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import type { IWorkoutSpanBridge } from "./IWorkoutSpanBridge";

/**
 * What the windows are built from.
 */
export interface IWorkoutContactProps {
  /**
   * The exercise.
   */
  kind: Pick<IAutoMovieMotionHumanWorkoutKind, "supports">;

  /**
   * The prop subject the kind's prop supports bear on, when one is named.
   */
  prop: string | undefined;

  /**
   * Each span's start, seconds, by its place among the spans.
   */
  starts: readonly number[];

  /**
   * Each repetition span's events and side.
   */
  between: readonly IWorkoutSpanBridge[];

  /**
   * The action's clock.
   */
  clock: IAutoMovieMotionClock;

  /**
   * The work's first share.
   */
  from: number;

  /**
   * The work's last share.
   */
  to: number;

  /**
   * Whether the body rises back to a recovered two-foot stance.
   */
  recovers: boolean;
}
