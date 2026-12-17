import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

/** An agreed carrier can supply the position before fitting the legs. */
export interface IHumanWalkWindow<
  Instant extends string,
> extends IAutoMovieMotionHumanStep.ILocomoteWindow<Instant> {
  /** Shared pelvis course on this actor's clock, already checked against each solo limit. */
  readonly sharedPosition?: IAutoMovieMotionHumanPreparedCurve;
}
