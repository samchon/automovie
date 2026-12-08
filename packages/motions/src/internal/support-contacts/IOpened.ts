import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { type ISupportContactPlaced } from "./ISupportContactPlaced";

/**
 * A window the keys have opened: its contact, how it bears and its ratios of
 * the sequence.
 */
export interface IOpened {
  contact: ISupportContactPlaced;
  borne: Pick<IAutoMovieMotionHumanContactWindow, "part" | "kind" | "support">;
  start: number;
  end: number;
}
