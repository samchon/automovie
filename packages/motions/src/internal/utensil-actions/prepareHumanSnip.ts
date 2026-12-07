import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
} from "../../authoring";
import type {
  AutoMovieMotionHumanUtensilTasks,
} from "../../tasks/AutoMovieMotionHumanUtensilTasks";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";

/** Stage the scissors' open, close and repeat grip. */
export function prepareHumanSnip(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.ISnip>,
): IAutoMovieMotionHumanPrepared {
  const { scissors, side, thumbRing, openSeconds, dwellSeconds, closeSeconds }: AutoMovieMotionHumanUtensilTasks.ISnip =
    context.params;
  const phases: IAutoMovieMotionHumanPhases<"start" | "opening" | "opened" | "closing" | "snipped" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "opening", length: openSeconds, fixed: true, event: false },
        { name: "opened", length: dwellSeconds, fixed: true },
        { name: "closing", length: closeSeconds, fixed: true },
        { name: "snipped", length: 0, fixed: true },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.carry(context, {
        phases,
        prop: scissors,
        sides: [side],
        start: "start",
        end: "end",
      }),
      AutoMovieMotionHumanHand.driveHeld(context, {
        phases,
        prop: scissors,
        side,
        by: { digit: "thumb", site: thumbRing },
        start: "start",
        time: "opened",
        holdEnd: "closing",
        end: "snipped",
      }),
    ],
    decisive: "snipped",
    family: "snip",
    interrupts: prepareRepeatGripCut("snip"),
  });
}
