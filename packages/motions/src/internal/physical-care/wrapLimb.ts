import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanTrace } from "../../primitives/human/authoring/contact/AutoMovieMotionHumanTrace";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { performLayered } from "../layered-action/performLayered";
import { carryHeld } from "../prop-custody/carryHeld";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";

/** Carry a held roll's point once along its course round a limb. */
export function wrapLimb(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IWrapBandage>,
): ReturnType<typeof performLayered> {
  const p: AutoMovieMotionHumanTasks.IWrapBandage = context.params;
  return performLayered<"start" | "wrap" | "wrapped" | "end">(context, {
    family: "wrapBandage",
    decisive: "wrapped",
    interrupts: prepareRepeatGripCut("wrapBandage"),
    timing: {
      phases: [
        { name: "wrap", length: p.seconds, fixed: true },
        { name: "wrapped", length: 0, fixed: true },
      ],
    },
    limbs: [
      AutoMovieMotionHumanTrace.tool({
        effector: { type: "held", prop: p.roll, site: p.site },
        frame: p.limb,
        path: p.path,
        start: "wrap",
        end: "wrapped",
      }),
    ],
    effects: [carryHeld(p.roll)],
  });
}
