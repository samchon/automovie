import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { type ISupportContactPlaced } from "../../compose/locomotion/ISupportContactPlaced";

/*
 * A reader told of each window as it opens, with the authored contact that
 * opened it.
 */
export type SupportWindowsObserve = (
  window: IAutoMovieMotionHumanContactWindow,
  contact: ISupportContactPlaced,
) => void;
