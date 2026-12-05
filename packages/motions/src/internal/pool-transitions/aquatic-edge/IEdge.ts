import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A pool edge in the world.
 */
export interface IEdge {
  /**
   * The edge prop's subject id.
   */
  id: string;

  /**
   * Where the deck meets the wall face, world metres.
   */
  lip: IAutoMovieVector3;

  /**
   * The unit horizontal direction out from the wall over the water.
   */
  out: IAutoMovieVector3;

  /**
   * The unit horizontal direction along the wall.
   */
  across: IAutoMovieVector3;
}
