import type { AutoMovieHumanSide, IAutoMovieMotionManner } from "@automovie/interface";

/** What every address states. */
export interface IAddressed {
  /** The sport, which may go on from the stance. */
  family: "racket" | "baseball";

  /** The hand that leads the implement; the one that holds it when absent. */
  hand?: AutoMovieHumanSide;

  /** Seconds the address is held; none when absent. */
  hold?: number;

  /** How it is performed. */
  manner?: IAutoMovieMotionManner;
}
