import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { CUT_WITH_KNIFE_AND_FORK } from "./CUT_WITH_KNIFE_AND_FORK";

/**
 * Draw the blade through the food the fork holds.
 *
 * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC3932548/
 */
export function prepareHumanCutWithKnifeAndFork(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.ICutWithKnifeAndFork>,
): ReturnType<typeof CUT_WITH_KNIFE_AND_FORK> {
  const { knife, knifeSide, blade, fork, forkSide, course, path }: AutoMovieMotionHumanUtensilTasks.ICutWithKnifeAndFork =
    context.params;
  return CUT_WITH_KNIFE_AND_FORK(context, {
    operands: [
      {
        type: "custodyCarry",
        props: { prop: fork, sides: [forkSide], start: "start", end: "end" },
      },
      {
        type: "custodyCarry",
        props: { prop: knife, sides: [knifeSide], start: "start", end: "end" },
      },
      {
        type: "traceAlong",
        props: {
          start: "cutStart",
          end: "cutEnd",
          frame: course,
          effector: { type: "held", prop: knife, site: blade },
          path,
        },
      },
    ],
  });
}
