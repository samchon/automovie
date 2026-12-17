import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { WRENCH_TURN } from "./WRENCH_TURN";

/**
 * Guide the held wrench through the authored turn keys.
 *
 * @see https://www.ccohs.ca/oshanswers/safety_haz/hand_tools/wrenches.html
 */
export function prepareHumanWrenchTurn(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IWrenchTurn>,
): ReturnType<typeof WRENCH_TURN> {
  const { wrench, side, frame, via, turned }: AutoMovieMotionHumanUtensilTasks.IWrenchTurn =
    context.params;
  return WRENCH_TURN(context, {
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
