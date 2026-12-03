import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/** An aimed one-handed delivery of a held sports ball. */
export interface IStyledSportBallThrow {
  /** The throwing hand. */
  side: AutoMovieHumanSide;
  /** A portable sphere already held by this hand alone. */
  ball: string;
  /** The style sets the release height, elevation and delivery time. */
  style: "overarm" | "underarm" | "toss";
  /** Where the ball's centre is meant to pass, in world metres. */
  target: IAutoMovieVector3;
}
