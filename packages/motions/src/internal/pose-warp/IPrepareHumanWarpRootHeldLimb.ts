import type { AutoMovieHumanLimb } from "@automovie/interface";

/**
 * A limb the parts beneath hold in the world over a window.
 */
export interface IPrepareHumanWarpRootHeldLimb {
  /** The limb. */
  limb: AutoMovieHumanLimb;

  /** The window's first second. */
  start: number;

  /** Its last second. */
  end: number;
}
