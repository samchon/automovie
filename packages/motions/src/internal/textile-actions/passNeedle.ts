import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanTrace } from "../../primitives/human/authoring/contact/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { performLayered } from "../layered-action/performLayered";
import { carryHeld } from "../prop-custody/carryHeld";

/** Pass a held needle's point into the cloth, beneath it, out and clear. */
export function passNeedle(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.ISewStitch>,
): ReturnType<typeof performLayered> {
  const p: AutoMovieMotionHumanTasks.ISewStitch = context.params;
  return performLayered<AutoMovieMotionHumanTasks.SewInstant>(context, {
    decisive: "pierced",
    timing: {
      phases: [
        { name: "insert", length: p.insertSeconds, fixed: true, event: false },
        { name: "pierced", length: p.passSeconds, fixed: true },
        { name: "underFabric", length: p.emergeSeconds, fixed: true },
        { name: "emerged", length: p.drawSeconds, fixed: true },
        { name: "drawn", length: 0, fixed: true },
      ],
    },
    limbs: [
      AutoMovieMotionHumanTrace.tool({
        effector: { type: "held", prop: p.needle, site: p.tip },
        frame: p.fabric,
        path: {
          type: "polyline",
          points: [p.ready, p.pierced, p.underFabric, p.emerged, p.drawn],
        },
        times: ["start", "pierced", "underFabric", "emerged", "drawn"],
        start: "start",
        end: "drawn",
      }),
    ],
    effects: [
      carryHeld(p.needle),
      ...(p.digits.length === 0
        ? []
        : [
            AutoMovieMotionHumanHand.sequence({
              side: p.side,
              prop: p.needle,
              keys: p.digits,
            }),
          ]),
    ],
  });
}
