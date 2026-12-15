import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import type {
  AutoMovieMotionHumanUtensilTasks,
} from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { prepareCustodyCarry } from "../custody/prepareCustodyCarry";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";

/** Stage the scissors' open, close and repeat grip. */
export function prepareHumanSnip(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.ISnip>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { scissors, side, thumbRing, openSeconds, dwellSeconds, closeSeconds }: AutoMovieMotionHumanUtensilTasks.ISnip =
    context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"opening" | "opened" | "closing" | "snipped">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "opening", length: openSeconds, fixed: true, event: false },
        { name: "opened", length: dwellSeconds, fixed: true },
        { name: "closing", length: closeSeconds, fixed: true },
        { name: "snipped", length: 0, fixed: true },
      ],
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | "opening" | "opened" | "closing" | "snipped" | "end"> = clock.value;
  const held: ReturnType<typeof prepareCustodyCarry> = prepareCustodyCarry(
    context,
    { phases, prop: scissors, sides: [side], start: "start", end: "end" },
  );
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      held,
      ...(held.success ? [AutoMovieMotionHumanHand.driveHeld(context, {
        phases,
        prop: scissors,
        side,
        by: { digit: "thumb", site: thumbRing },
        start: "start",
        time: "opened",
        holdEnd: "closing",
        end: "snipped",
      })] : []),
    ],
    decisive: "snipped",
    family: "snip",
    interrupts: prepareRepeatGripCut("snip"),
  });
}
