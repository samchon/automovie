import type {
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** Let a cut enter once the handling motion has recovered. */
export const WARDROBE_RECOVERY_CUTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "any", window: "fromRelax" }],
  });
