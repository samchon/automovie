import type { AutoMovieHumanSide } from "@automovie/interface";

import { prepareCatchObjectFingers } from "../prepareCatchObjectFingers";
import type { ICatchPreferredPalm } from "./ICatchPreferredPalm";

/**
 * One arm's preferred material contact and its finger orientation reader.
 */
export interface ICatchReceivePalm {
  side: AutoMovieHumanSide;
  at: ICatchPreferredPalm;
  finger: ReturnType<ReturnType<typeof prepareCatchObjectFingers>>;
}
