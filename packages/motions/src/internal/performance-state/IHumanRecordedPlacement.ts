import type {
  IAutoMovieIntent,
  IAutoMovieIntentTiming,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { IResults as IPreparePaceHumanMotionResults } from "../action-placement/prepare-pace-human-motion/IResults";
import type { IPropRead } from "../human-performance-aim/prepare-human-context/IPropRead";
import type { IHumanPlacementDependency } from "./IHumanPlacementDependency";

/** One placed non-overlay intent captured on a provisional pass for unaffected reuse. */
export interface IHumanRecordedPlacement {
  readonly intent: IAutoMovieIntent;
  readonly subject: string;
  readonly start: number;
  readonly asked: number | undefined;
  readonly blend: number | undefined;
  readonly cut: IAutoMovieMotionHumanInterruptRow | undefined;
  readonly entrySecond: number;
  readonly previousEntry: number | undefined;
  readonly previousEnd: number | undefined;
  readonly motion: IAutoMovieMotionHumanPrepared;
  readonly timing: IAutoMovieIntentTiming;
  readonly tempo: number | undefined;
  readonly results: IPreparePaceHumanMotionResults;
  readonly dependency: IHumanPlacementDependency;
  readonly baseIndependent: boolean;
  readonly propReads: readonly IPropRead[];
  readonly warnings: readonly IAutoMovieMotionError[] | undefined;
}
