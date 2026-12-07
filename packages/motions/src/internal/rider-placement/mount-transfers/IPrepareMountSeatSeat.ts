import type { IAutoMovieVector3 } from "@automovie/interface";

import type { Span } from "./Span";

/**
 * A neutral bearing and the connected interval certified around it.
 */
export interface IPrepareMountSeatSeat {
  /**
   * The anatomically posed socket in the seat's local frame, metres.
   */
  point: IAutoMovieVector3;

  /**
   * The sagittal nonpenetration interval at the same height, metres.
   */
  range: Span;
}
