import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHandover,
} from "@automovie/interface";

/** A hand-over as both of its roles declare it. */
export interface IHandover {
  /** The role this performer plays. */
  role: "giver" | "receiver";

  /** The giving performer. */
  giver: string;

  /** The receiving performer. */
  receiver: string;

  /** The giving hand; the giver's dominant one when absent. */
  giverHand: AutoMovieHumanSide | undefined;

  /** The receiving hand; the receiver's dominant one when absent. */
  receiverHand: AutoMovieHumanSide | undefined;

  /** The passed prop. */
  prop: string;

  /** The grip on it that the receiver takes. */
  handle: string;

  /** How the hand-over ends; `transfer` when absent. */
  outcome: IAutoMovieMotionHumanHandover.Outcome | undefined;
}
