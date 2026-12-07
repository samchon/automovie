import type { AutoMovieHumanSide } from "@automovie/interface";

import type { ICatchPreferredPalm } from "./ICatchPreferredPalm";
import { prepareCatchObjectFingers } from "../prepareCatchObjectFingers";

/**
 * One arm's preferred material contact and its finger orientation reader.
 */
export interface ICatchReceivePalm {
  side: AutoMovieHumanSide;
  at: ICatchPreferredPalm;
  finger: ReturnType<ReturnType<typeof prepareCatchObjectFingers>>;
}
