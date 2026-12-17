import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring";
import type {
  AutoMovieMotionHumanUtensilTasks,
} from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { WRENCH_TURN } from "./WRENCH_TURN";
import type { WrenchTurnPhase } from "./WrenchTurnPhase";

/**
 * Guide the held wrench through the authored turn keys.
 *
 * @see https://www.ccohs.ca/oshanswers/safety_haz/hand_tools/wrenches.html
 */
export function prepareHumanWrenchTurn(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IWrenchTurn>,
): ReturnType<typeof WRENCH_TURN> {
  const { wrench, side, frame, via, turned, firstSeconds, finishSeconds }: AutoMovieMotionHumanUtensilTasks.IWrenchTurn =
    context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<WrenchTurnPhase>> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "turning", length: firstSeconds, fixed: true, event: false },
        { name: "via", length: finishSeconds, fixed: true, event: false },
        { name: "turned", length: 0, fixed: true },
      ],
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<WrenchTurnPhase | "start" | "end"> = clock.value;
  return WRENCH_TURN(context, {
    clocks: [phases],
    operands: [
      {
        type: "custodyMove",
        props: {
          prop: wrench,
          lead: side,
          frame,
          path: [
            { time: "via", pose: via },
            { time: "turned", pose: turned },
          ],
        },
      },
    ],
  });
}
