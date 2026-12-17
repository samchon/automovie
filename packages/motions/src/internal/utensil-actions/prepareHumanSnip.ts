import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { SNIP } from "./SNIP";

/** Snip once with the held scissors. */
export function prepareHumanSnip(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.ISnip>,
): ReturnType<typeof SNIP> {
  const { scissors, side, thumbRing }: AutoMovieMotionHumanUtensilTasks.ISnip = context.params;
  return SNIP(context, {
    operands: [
      {
        type: "custodyCarry",
        props: { prop: scissors, sides: [side], start: "start", end: "end" },
      },
      {
        type: "handDriveHeld",
        props: {
          prop: scissors,
          side,
          by: { digit: "thumb", site: thumbRing },
          start: "start",
          time: "opened",
          holdEnd: "closing",
          end: "snipped",
        },
      },
    ],
  });
}
