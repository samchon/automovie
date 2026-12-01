import type {
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IPreparedPostureLaid } from "./IPreparedPostureLaid";
import type { IPreparedPostureSolved } from "./IPreparedPostureSolved";

/*
 * How a preparation solves the goals of an act whose fits are not prepared yet,
 * at the second it reads it.
 */
export interface IPreparedPostureSolver {
  /* Solve a laid motion's goals and write their joints. */
  close(
    props: IAutoMovieMotionHumanEvaluator.ISample,
    posture: IAutoMovieMotionHumanPosture,
    laid: IPreparedPostureLaid,
    bare: IAutoMovieMotionHumanPosture | undefined,
  ): readonly IPreparedPostureSolved[];

  /* Solve the planted limbs again over a transition's offsets. */
  plant(
    props: IAutoMovieMotionHumanEvaluator.ISample,
    posture: IAutoMovieMotionHumanPosture,
    solved: IPreparedPostureSolved,
  ): void;
}
