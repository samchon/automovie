import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanRun,
} from "@automovie/interface";

import {
  RUN_INTERRUPTS,
  RUN_NAME,
  RUN_YIELDS,
  planRun,
} from "../../compose/locomotion/run";

/* The base law for the named run rows. */
export const run: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanRun.IParams> =
  {
    name: RUN_NAME,
    interrupts: RUN_INTERRUPTS,
    yields: RUN_YIELDS,
    plan: planRun,
  };
