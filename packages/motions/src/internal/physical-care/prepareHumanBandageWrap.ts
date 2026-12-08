import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanTrace,
} from "../../authoring";
import type { AutoMovieMotionHumanTasks } from "../../tasks/AutoMovieMotionHumanTasks";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";

/**
 * Follow a staged limb with the held roll's material site.
 *
 * @see https://www.stjohn.org.nz/first-aid/first-aid-library/immediate-first-aid1/dressings-and-bandages/
 */
export function prepareHumanBandageWrap(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IWrapBandage>,
): IAutoMovieMotionHumanPrepared {
  const { roll, site, limb, path, seconds }: AutoMovieMotionHumanTasks.IWrapBandage = context.params;
  const phases: IAutoMovieMotionHumanPhases<"start" | "wrap" | "wrapped" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "wrap", length: seconds, fixed: true },
        { name: "wrapped", length: 0, fixed: true },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanTrace.along(context, {
        phases,
        start: "wrap",
        end: "wrapped",
        frame: limb,
        effector: { type: "held", prop: roll, site },
        path,
      }),
    ],
    decisive: "wrapped",
    family: "wrapBandage",
    interrupts: prepareRepeatGripCut("wrapBandage"),
  });
}
