import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * The physically modeled gripping parts of one anchored capture.
 */
export interface IApproach {
  /**
   * Catching performer.
   */
  subject: string;

  /**
   * Hand named by the captured grip.
   */
  side: AutoMovieHumanSide;

  /**
   * First film second of the fitted reception.
   */
  start: number;

  /**
   * Film second when the held state takes custody.
   */
  end: number;
}
