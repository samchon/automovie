import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../authoring/index";

export const HEEL_BOUNCE_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "rise", window: { start: "heelDown", end: 1 } },
      { target: "seatedHeelBounce", window: { start: "heelDown", end: 1 } },
    ],
  });
