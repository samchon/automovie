import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWalkPoleFrameHand } from "./IWalkPoleFrameHand";

/**
 * A long prop and the hands that hold it.
 */
export interface IWalkPoleFramePole {
  /**
   * The prop's subject id.
   */
  prop: string;

  /**
   * The holding hands, the carrying one (the farther from the end) first.
   */
  hands: IWalkPoleFrameHand[];

  /**
   * The end, metres, in the prop's frame.
   */
  end: IAutoMovieVector3;

  /**
   * The unit axis from the carrying hand's grip to the end, in the prop's
   * frame.
   */
  axis: IAutoMovieVector3;

  /**
   * The carrying hand's grip to the end, metres.
   */
  length: number;

  /**
   * How far along the axis the other hand holds from the carrying hand,
   * metres: the fulcrum; 0 with one hand.
   */
  fulcrum: number;
}
