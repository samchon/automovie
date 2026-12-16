import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import type {
  AutoMovieMotionHumanUtensilTasks,
} from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";
import { CUT_WITH_KNIFE_AND_FORK } from "./CUT_WITH_KNIFE_AND_FORK";
import type { HumanCutWithKnifeAndForkPhase } from "./HumanCutWithKnifeAndForkPhase";

/**
 * Stage the cutting course over the fork's support.
 *
 * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC3932548/
 */
export function prepareHumanCutWithKnifeAndFork(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.ICutWithKnifeAndFork>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { knife, knifeSide, blade, fork, forkSide, course, path, seconds }: AutoMovieMotionHumanUtensilTasks.ICutWithKnifeAndFork =
    context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<HumanCutWithKnifeAndForkPhase>> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "cutStart", length: seconds, fixed: true },
        { name: "cutEnd", length: 0, fixed: true },
      ],
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | HumanCutWithKnifeAndForkPhase | "end"> = clock.value;
  return CUT_WITH_KNIFE_AND_FORK(context, {
    clocks: [phases],
    // The cut table is read only once both grips and the trace are admitted.
    get interrupts(): IAutoMovieMotionHumanPreparedCuts {
      return prepareRepeatGripCut("cutWithKnifeAndFork");
    },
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
