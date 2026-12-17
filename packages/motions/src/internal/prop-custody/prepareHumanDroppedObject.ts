import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanHousehold } from "../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { PROP_DROP } from "./PROP_DROP";

/**
 * Let go of the held prop at its displayed velocity and relax the hand.
 *
 * @see https://openstax.org/books/university-physics-volume-1/pages/3-5-free-fall
 */
export function prepareHumanDroppedObject(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHousehold.IDropObject>,
): ReturnType<typeof PROP_DROP> {
  const { prop, side }: AutoMovieMotionHumanHousehold.IDropObject = context.params;
  return PROP_DROP(context, {
    operands: [
      {
        type: "custodyLaunch",
        props: { prop, sides: [side], time: "dropped", aim: { type: "inherit" } },
      },
      {
        type: "handShape",
        props: { side, shape: "relaxed", start: "dropped" },
      },
    ],
  });
}
