import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import type { ILadderPlacing } from "./ILadderPlacing";

/**
 * A stance of the route and the placing laid for each of its contacts, in the
 * contacts' order.
 */
export interface ILadderStanced {
  stance: IAutoMovieMotionHumanSupport.IStance;
  placings: readonly ILadderPlacing[];
}
