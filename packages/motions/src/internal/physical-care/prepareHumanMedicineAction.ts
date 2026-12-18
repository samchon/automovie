import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanHousehold } from "../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { MEDICINE } from "./MEDICINE";

/**
 * Move the held cup to the lips, tip it, keep it tipped and lower it.
 *
 * @see https://www.accessdata.fda.gov/drugsatfda_docs/label/2009/022011s002lbl.pdf#page=21
 */
export function prepareHumanMedicineAction(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHousehold.ITakeMedicine>,
): ReturnType<typeof MEDICINE> {
  const { cup, side, mouth, atLips, tipped, lowered }: AutoMovieMotionHumanHousehold.ITakeMedicine =
    context.params;
  return MEDICINE(context, {
    operands: [
      {
        type: "custodyMove",
        props: {
          prop: cup,
          lead: side,
          frame: mouth,
          path: [
            { time: "atLips", pose: atLips },
            { time: "tipped", pose: tipped },
            { time: "lower", pose: tipped },
            { time: "end", pose: lowered },
          ],
        },
      },
    ],
  });
}
