import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStageProp,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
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
      limbs: [
        AutoMovieMotionHumanReach.arm({
          side: p.hand,
          stages: [
            {
              type: "goal",
              goal: {
                effector: { type: "held", prop: p.prop },
                target: {
                  type: "offset",
                  of: { type: "root" },
                  transform: p.pose,
                },
                align: "frame",
              },
              start: "accent",
              end: "restore",
            },
          ],
          start: "start",
          back: "end",
          recourse: [],
        }),
      ],
    },
  );
}
