import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { SCOOP } from "./SCOOP";

/** Scoop and lift once with the held spoon. */
export function prepareHumanScoop(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IScoop>,
): ReturnType<typeof SCOOP> {
  const { spoon, side, frame, ready, loaded, lifted, food }: AutoMovieMotionHumanUtensilTasks.IScoop =
    context.params;
  return SCOOP(context, {
    operands: [
      {
        type: "custodyMove",
        props: {
          prop: spoon,
          lead: side,
          frame,
          path: [
            { time: "start", pose: ready },
            { time: "scooped", pose: loaded },
            { time: "lifted", pose: lifted },
          ],
        },
      },
    ],
    groups: [
      food === undefined
        ? []
        : [
            {
              type: "custodyTransfer",
              props: {
                prop: food.prop,
                to: { type: "mount", entity: spoon, site: food.point },
                time: "scooped",
              },
            },
          ],
    ],
  });
}
