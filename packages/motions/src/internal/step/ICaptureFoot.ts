import type { AutoMovieHumanSide } from "@automovie/interface";

import type { ICaptureSwing } from "./ICaptureSwing";

/**
 * A foot, its contact's part and its own swings, in order.
 */
export interface ICaptureFoot {
  side: AutoMovieHumanSide;
  part: "leftFoot" | "rightFoot";
  swings: readonly ICaptureSwing[];
}
