import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { CHOPSTICK_PINCH } from "./CHOPSTICK_PINCH";

/**
 * Pinch once with the held chopsticks.
 *
 * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC6938489/
 */
export function prepareHumanChopstickPinch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IPinchChopsticks>,
): ReturnType<typeof CHOPSTICK_PINCH> {
  const { chopsticks, side, indexSite }: AutoMovieMotionHumanUtensilTasks.IPinchChopsticks =
    context.params;
  return CHOPSTICK_PINCH(context, {
    operands: [
      {
        type: "custodyCarry",
        props: { prop: chopsticks, sides: [side], start: "start", end: "end" },
      },
      {
        type: "handDriveHeld",
        props: {
          prop: chopsticks,
          side,
          by: { digit: "index", site: indexSite },
          start: "start",
          time: "pinched",
          holdEnd: "opening",
          end: "end",
        },
      },
    ],
  });
}
