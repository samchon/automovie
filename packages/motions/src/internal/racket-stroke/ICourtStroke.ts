import type {
  AutoMovieHumanSide,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { CourtStrokeKind } from "./CourtStrokeKind";

/** One stroke by the hand or the racket it holds. */
export interface ICourtStroke {
  /** The stroke. */
  kind: CourtStrokeKind;

  /** What may take over from it, beside standing and walking. */
  family: "racket" | "ballSport";

  /** The striking hand; the dominant one when absent. */
  hand?: AutoMovieHumanSide;

  /** The held racket; the hand itself strikes when absent. */
  implement?: string;

  /** Where the contact is, world metres; where the stroke puts it when absent. */
  contactAt?: IAutoMovieVector3;

  /** How it is performed. */
  manner?: IAutoMovieMotionManner;
}
