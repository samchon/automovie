import type { IAutoMovieMotionManner } from "@automovie/interface";

import type { IPinnedPhaseSpan } from "./IPinnedPhaseSpan";
import type { IUnpinnedPhaseSpan } from "./IUnpinnedPhaseSpan";

/** The phases' spans and manner a pinned layout is placed against. */
export interface IPhaseTimingLayout {
  /** Each span in order, pinned ones by their phase index. */
  readonly spans: readonly (IPinnedPhaseSpan | IUnpinnedPhaseSpan)[];

  /** The occurrence's tempo and hold. */
  readonly modifiers: Pick<IAutoMovieMotionManner.IModifiers, "tempo" | "hold">;

  /** The manner's span factors. */
  readonly manner: IAutoMovieMotionManner.ISpans;
}
