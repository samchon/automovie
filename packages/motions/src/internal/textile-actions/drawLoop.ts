import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanTrace } from "../../primitives/human/authoring/contact/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { performLayered } from "../layered-action/performLayered";
import { carryHeld } from "../prop-custody/carryHeld";

/** Draw yarn through a loop with one needle while the other rests in hand. */
export function drawLoop(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IKnitStitch>,
): ReturnType<typeof performLayered> {
  const p: AutoMovieMotionHumanTasks.IKnitStitch = context.params;
  return performLayered<AutoMovieMotionHumanTasks.KnitInstant>(context, {
    decisive: "drawn",
    timing: {
      phases: [
        { name: "insert", length: p.insertSeconds, fixed: true, event: false },
        { name: "inserted", length: p.wrapSeconds, fixed: true },
        { name: "wrapped", length: p.drawSeconds, fixed: true },
        { name: "drawn", length: p.slipSeconds, fixed: true },
        { name: "slipped", length: 0, fixed: true },
      ],
    },
    limbs: [
      AutoMovieMotionHumanTrace.tool({
        effector: { type: "held", prop: p.needle, site: p.tip },
        frame: p.restingNeedle,
        path: {
          type: "polyline",
          points: [p.ready, p.inserted, p.wrapped, p.drawn, p.slipped],
        },
        times: ["start", "inserted", "wrapped", "drawn", "slipped"],
        elbow: { type: "strain" },
        start: "start",
        end: "slipped",
      }),
    ],
    effects: [
      carryHeld(p.restingNeedle.prop),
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
