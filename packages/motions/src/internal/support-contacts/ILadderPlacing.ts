import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import type { ILadderPoint } from "./ILadderPoint";

/**
 * A contact the route lays, and the point it stages on a prop if it stages one.
 */
export interface ILadderPlacing {
  contact: IAutoMovieMotionHumanSupport.IContact;
  staged?: ILadderPoint;
}
