import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

/**
 * The shared geometry of the two rolling contacts.
 */
export interface IRoll {
  /**
   * Each of this performer's sides' contact centre, world metres.
   */
  centre: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>;

  /**
   * The roll's in-line axis, shared by both partners: from the first subject
   * toward the second.
   */
  line: IAutoMovieVector3;

  /**
   * This performer's forward, toward the partner.
   */
  forward: IAutoMovieVector3;

  /**
   * This performer's left.
   */
  left: IAutoMovieVector3;

  /**
   * The roll phase offset of each of this performer's sides, radians, shared by
   * the side's two forearms.
   */
  phase: Readonly<Record<AutoMovieHumanSide, number>>;
}
