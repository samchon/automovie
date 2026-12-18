import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionParams,
  IAutoMovieMotionHumanPartStepOver,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { DOUBLE_SUPPORT } from "./DOUBLE_SUPPORT";
import { SETTLE } from "./SETTLE";
import { STANDING_STEP_OVER } from "./STANDING_STEP_OVER";

/** Step over a fixed kerb or hurdle and settle with both feet beyond it. */
export function standingStepOver(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanActionParams["stepOver"]
  >,
): ReturnType<typeof STANDING_STEP_OVER> {
  const { manner, ...stride }: IAutoMovieMotionHumanActionParams["stepOver"] =
    context.params;
  const operation: IAutoMovieMotionHumanPartStepOver<
    "leadToeOff" | "leadContact" | "trailToeOff" | "trailContact"
  > = AutoMovieMotionHumanStep.over({
    ...stride,
    times: {
      leadToeOff: "leadToeOff",
      leadContact: "leadContact",
      trailToeOff: "trailToeOff",
      trailContact: "trailContact",
    },
  });
  return STANDING_STEP_OVER(context, {
    timing: {
      manner,
      phases: [
        { name: "prepare", length: DOUBLE_SUPPORT, event: false },
        {
          name: "leadToeOff",
          length: AutoMovieMotionHumanStep.measureOver(operation, {
            start: "leadToeOff",
            end: "leadContact",
          }),
        },
        { name: "leadContact", length: DOUBLE_SUPPORT },
        {
          name: "trailToeOff",
          length: AutoMovieMotionHumanStep.measureOver(operation, {
            start: "trailToeOff",
            end: "trailContact",
          }),
        },
        { name: "trailContact", length: SETTLE },
      ],
    },
    operands: [operation],
  });
}
