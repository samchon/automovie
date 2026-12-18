import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStageProp,
} from "@automovie/interface";

import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { performLayered } from "../layered-action/performLayered";

/** Bring a held prop to its display pose on a cue, then back as it was held. */
export function playPropCue(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStageProp.ICue>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanStageProp.ICue = context.params;
  return performLayered<"approach" | "accent" | "restore" | "start" | "end">(
    context,
    {
      overlay: true,
      decisive: "accent",
      interrupts: defineHumanCuts({
        rows: [{ target: "any", window: { start: "restore", end: 1 } }],
      }),
      timing: {
        phases: [
          { name: "approach", length: p.approach, fixed: true, event: false },
          { name: "accent", length: p.hold, fixed: true },
          { name: "restore", length: p.recover, fixed: true },
        ],
      },
      // The gripping hand carries the prop it holds, so the hold passes to
      // this move: from where the prop was entered, to the display pose in the
      // performer's root frame, and back.
      limbs: [
        {
          type: "custodyMove",
          props: {
            frame: { type: "root" },
            prop: p.prop,
            lead: p.hand,
            path: [
              { time: "start", pose: { type: "root", entity: p.prop } },
              { time: "accent", pose: p.pose },
              { time: "restore", pose: p.pose },
              { time: "end", pose: { type: "root", entity: p.prop } },
            ],
            recourse: [],
          },
        },
      ],
    },
  );
}
