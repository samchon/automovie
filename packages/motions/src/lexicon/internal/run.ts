import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanRun,
} from "@automovie/interface";

import { RUN_INTERRUPTS } from "../../compose/locomotion/RUN_INTERRUPTS";
import { RUN_NAME } from "../../compose/locomotion/RUN_NAME";
import { RUN_YIELDS } from "../../compose/locomotion/RUN_YIELDS";
import { planRun } from "../../compose/locomotion/planRun";

/* The base law for the named run rows. */
export const run: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanRun.IParams> =
  {
    name: RUN_NAME,
    interrupts: RUN_INTERRUPTS,
    yields: RUN_YIELDS,
    plan: planRun,
  };
