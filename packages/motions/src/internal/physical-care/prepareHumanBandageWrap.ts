import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanTrace,
} from "../../authoring";
import type { AutoMovieMotionHumanTasks } from "../../tasks/AutoMovieMotionHumanTasks";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";
import { humanStrokeSideOf } from "../repeat-placement/humanStrokeSideOf";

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
  const effector: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop: roll,
    site,
  };
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      // The hand that holds the roll keeps it round the limb.
      AutoMovieMotionHumanCustody.carry(context, {
        phases,
        prop: roll,
        sides: [humanStrokeSideOf(context, effector)],
        start: "start",
        end: "end",
      }),
      AutoMovieMotionHumanTrace.along(context, {
        phases,
        start: "wrap",
        end: "wrapped",
        frame: limb,
        effector,
        path,
      }),
    ],
    decisive: "wrapped",
    family: "wrapBandage",
    interrupts: prepareRepeatGripCut("wrapBandage"),
  });
}
