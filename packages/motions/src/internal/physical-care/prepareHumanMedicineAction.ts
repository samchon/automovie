import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartCustodyMove,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanPhases,
  type AutoMovieMotionHumanAuthoring,
} from "../../primitives/human/authoring";
import type {
  AutoMovieMotionHumanHousehold,
} from "../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { HOUSEHOLD_END_CUT } from "../household-placement/HOUSEHOLD_END_CUT";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareMedicineDose } from "./prepareMedicineDose";

/**
 * Guide a held dose through the staged hand-to-mouth contact.
 *
 * @see https://www.accessdata.fda.gov/drugsatfda_docs/label/2009/022011s002lbl.pdf#page=21
 */
export function prepareHumanMedicineAction(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHousehold.ITakeMedicine>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const {
    cup, side, mouth, atLips, tipped, lowered, raiseSeconds, tipSeconds,
    dwellSeconds, lowerSeconds,
  }: AutoMovieMotionHumanHousehold.ITakeMedicine = context.params;
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<
    "start" | "raise" | "atLips" | "tipped" | "lower" | "end"
  >, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "raise", length: raiseSeconds, fixed: true, event: false },
        { name: "atLips", length: tipSeconds, fixed: true },
        { name: "tipped", length: dwellSeconds, fixed: true },
        { name: "lower", length: lowerSeconds, fixed: true },
      ],
    },
  );
  if (!timing.success) return timing;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "raise" | "atLips" | "tipped" | "lower" | "end"
  > = timing.value;
  return withContactWarnings(
    prepareMedicineDose(context, {
      clocks: [phases],
      operands: [
        {
          type: "custodyMove",
          get props(): IAutoMovieMotionHumanPartCustodyMove<
            "start" | "raise" | "atLips" | "tipped" | "lower" | "end"
          >["props"] {
            return {
              prop: cup,
              lead: side,
              frame: mouth,
              path: [
                { time: "atLips", pose: atLips },
                { time: "tipped", pose: tipped },
                { time: "lower", pose: tipped },
                { time: "end", pose: lowered },
              ],
            };
          },
        } satisfies IAutoMovieMotionHumanPartCustodyMove<
          "start" | "raise" | "atLips" | "tipped" | "lower" | "end"
        >,
      ],
      interrupts: HOUSEHOLD_END_CUT,
    }),
    timing,
  );
}
