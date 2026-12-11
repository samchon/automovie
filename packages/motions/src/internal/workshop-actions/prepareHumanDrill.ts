import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanTrace,
} from "../../authoring";
import type {
  AutoMovieMotionHumanUtensilTasks,
} from "../../tasks/AutoMovieMotionHumanUtensilTasks";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";

/**
 * Stage trigger travel and material bit feed on the same clock.
 *
 * @see https://www.bosch-professional.com/binary/manualsmedia/o479476v21_160992A9WR_202408.pdf#page=12
 */
export function prepareHumanDrill(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IDrill>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const {
    drill: tool, side, trigger, bit, work, ready, depth, squeezeSeconds,
    feedSeconds, withdrawSeconds, releaseSeconds,
  }: AutoMovieMotionHumanUtensilTasks.IDrill = context.params;
  const phases: IAutoMovieMotionHumanPhases<"start" | "squeeze" | "feed" | "fed" | "withdrawn" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "squeeze", length: squeezeSeconds, fixed: true, event: false },
        { name: "feed", length: feedSeconds, fixed: true },
        { name: "fed", length: withdrawSeconds, fixed: true },
        { name: "withdrawn", length: releaseSeconds, fixed: true },
      ],
    });
  const ratio: (seconds: number) => number = phases.linear("feed", "withdrawn");
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.carry(context, {
        phases,
        prop: tool,
        sides: [side],
        start: "start",
        end: "end",
      }),
      readHumanValidation(context, () => AutoMovieMotionHumanHand.driveHeld(context, {
        phases,
        prop: tool,
        side,
        by: { digit: "index", site: trigger },
        start: "start",
        time: "feed",
        holdEnd: "withdrawn",
        end: "end",
      })),
      AutoMovieMotionHumanTrace.along(context, {
        phases,
        start: "feed",
        end: "withdrawn",
        frame: work,
        effector: { type: "held", prop: tool, site: bit },
        path: { type: "polyline", points: [ready, depth, ready] },
        ratios: [0, ratio(phases.time("fed")), 1],
      }),
    ],
    decisive: "fed",
    family: "drill",
    interrupts: prepareRepeatGripCut("drill"),
  });
}
