import type { IAutoMovieMotionManner } from "@automovie/interface";

/** The phases' spans and manner a pinned layout is placed against. */
export interface IPhaseTimingLayout {
  /** Each span in order, pinned ones by their phase index. */
  readonly spans: readonly (IPinnedPhaseSpan | IUnpinnedPhaseSpan)[];

  /** The occurrence's tempo and hold. */
  readonly modifiers: Pick<IAutoMovieMotionManner.IModifiers, "tempo" | "hold">;

  /** The manner's span factors. */
  readonly manner: IAutoMovieMotionManner.ISpans;
}

/** A span whose duration is a phase's, which a pin may replace. */
interface IPinnedPhaseSpan {
  readonly opening: string;
  readonly index: number;
}

/** A span of fixed duration. */
interface IUnpinnedPhaseSpan {
  readonly opening: string;
  readonly duration: number;
}
