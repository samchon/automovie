import type { AutoMovieHumanSide } from "@automovie/interface";

/** A held control's side and carried local contact. */
export interface IAquaticSailControl {
  /**
   * The holding hand.
   */
  side: AutoMovieHumanSide;

  /**
   * The craft's handle affordance id, such as the tiller or the mainsheet.
   */
  handle: string;
}
