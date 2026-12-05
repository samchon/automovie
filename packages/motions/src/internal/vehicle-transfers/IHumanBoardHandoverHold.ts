import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A hand held on a point at an instant.
 */
export interface IHumanBoardHandoverHold {
  /**
   * The hand.
   */
  side: AutoMovieHumanSide;

  /**
   * Where it holds, world metres.
   */
  point: IAutoMovieVector3;
}
