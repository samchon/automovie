import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { UNDERBODY_REACH } from "./UNDERBODY_REACH";

/** Lay a palm on a point overhead while lying, hold it there and return. */
export function reachUnderbody(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IWorkUnderCar>,
): ReturnType<(typeof UNDERBODY_REACH)["left"]> {
  const p: AutoMovieMotionHumanTasks.IWorkUnderCar = context.params;
  return UNDERBODY_REACH[p.side](context, {
    timing: {
      phases: [
        {
          name: "approach",
          length: p.approachSeconds,
          fixed: true,
          event: false,
        },
        { name: "contact", length: p.holdSeconds, fixed: true },
        { name: "withdraw", length: p.withdrawSeconds, fixed: true },
      ],
    },
    groups: [
      [
        AutoMovieMotionHumanReach.arm({
          side: p.side,
          stages: [
            {
              type: "goal",
              start: "contact",
              end: "withdraw",
              touch: true,
              goal: {
                effector: { type: "hand", side: p.side, surface: "palm" },
                target: p.target,
                align: "contact",
                track: "frozen",
              },
            },
          ],
          recourse: [],
          back: "end",
        }),
      ],
    ],
  });
}
