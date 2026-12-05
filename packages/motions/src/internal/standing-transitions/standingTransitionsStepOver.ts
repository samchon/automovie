import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanActionParams, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanStep, IAutoMovieMotionHumanPhases } from "@automovie/interface";
import { AutoMovieMotionHumanStep, AutoMovieMotionHumanPhases, AutoMovieMotionHumanAuthoring } from "../../authoring/index";

import type { StepOverInstant } from "./StepOverInstant";
import { DOUBLE_SUPPORT } from "./DOUBLE_SUPPORT";
import { SETTLE } from "./SETTLE";
import { STEP_OVER_CUTS } from "./STEP_OVER_CUTS";

/**
 * Steps over a fixed kerb or hurdle and settles with both feet beyond it.
 */
export function standingTransitionsStepOver(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanActionParams["stepOver"]
  >,
): IAutoMovieMotionHumanPrepared {
  const {
    obstacle,
    manner,
    ...landing
  }: IAutoMovieMotionHumanActionParams["stepOver"] = context.params;
  const { lead, trail }: IAutoMovieMotionHumanStep.IOverMeasure =
    AutoMovieMotionHumanStep.measureOver(context, { obstacle });
  const phases: IAutoMovieMotionHumanPhases<StepOverInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      ...(manner === undefined ? {} : { manner }),
      phases: [
        { name: "prepare", length: DOUBLE_SUPPORT, event: false },
        { name: "leadToeOff", length: lead },
        { name: "leadContact", length: DOUBLE_SUPPORT },
        { name: "trailToeOff", length: trail },
        { name: "trailContact", length: SETTLE },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanStep.over(context, {
      ...landing,
      phases,
      obstacle,
      times: {
        leadToeOff: "leadToeOff",
        leadContact: "leadContact",
        trailToeOff: "trailToeOff",
        trailContact: "trailContact",
      },
    }),
    parts: [],
    interrupts: STEP_OVER_CUTS,
  });
}
