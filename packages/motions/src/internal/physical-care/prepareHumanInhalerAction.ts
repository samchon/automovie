import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanHousehold } from "../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { INHALER } from "./INHALER";

/**
 * Move the held inhaler to the lips, press it there and lower it.
 *
 * @see https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/219622Orig1s000lbl.pdf#page=31
 */
export function prepareHumanInhalerAction(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHousehold.IUseInhaler>,
): ReturnType<typeof INHALER> {
  const { inhaler, side, mouth, sealed, lowered, press }: AutoMovieMotionHumanHousehold.IUseInhaler =
    context.params;
  return INHALER(context, {
    operands: [
      {
        type: "custodyMove",
        props: {
          prop: inhaler,
          lead: side,
          frame: mouth,
          path: [
            { time: "sealed", pose: sealed },
            { time: "lower", pose: sealed },
            { time: "end", pose: lowered },
          ],
        },
      },
      {
        type: "handSequence",
        props: {
          side,
          prop: inhaler,
          start: "sealed",
          back: "lower",
          keys: [{ time: "actuated", digits: [press], stop: true }],
        },
      },
    ],
  });
}
