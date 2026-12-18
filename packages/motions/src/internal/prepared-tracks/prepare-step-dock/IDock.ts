import type {
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanSupportTransfer,
} from "@automovie/interface";

/** The support transfer and the names of its two toe-offs and landings. */
export interface IDock<Instant extends string>
  extends IAutoMovieMotionHumanSupportTransfer {
  cues: IAutoMovieMotionHumanStep.IOverAt<Instant>;
}
