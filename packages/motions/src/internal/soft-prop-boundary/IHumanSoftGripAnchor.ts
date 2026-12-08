import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A particle contact owned by one hand over a half-open grip window. */
export interface IHumanSoftGripAnchor {
  /**
   * The particle held.
   */
  particle: number;

  /**
   * The gripping person.
   */
  person: string;

  /**
   * The gripping hand.
   */
  side: AutoMovieHumanSide;

  /**
   * The grip's first film second.
   */
  start: number;

  /**
   * The grip's last film second.
   */
  end: number;

  /** The world point of its hand's socket by replay step. */
  place: (k: number) => IAutoMovieVector3;
}
