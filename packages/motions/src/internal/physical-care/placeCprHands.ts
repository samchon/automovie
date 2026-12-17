import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartReachArm,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { CPR_PALMS } from "./CPR_PALMS";

/** Lay both palms on their places and lean the trunk over them. */
export function placeCprHands(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.ICprReach>,
): ReturnType<typeof CPR_PALMS> {
  const p: AutoMovieMotionHumanTasks.ICprReach = context.params;
  return CPR_PALMS(context, {
    timing: {
      phases: [
        { name: "approach", length: p.reachSeconds, fixed: true, event: false },
        { name: "handsPlaced", length: p.holdSeconds, fixed: true },
      ],
    },
    groups: [
      [
        AutoMovieMotionHumanReach.both({
          left: lay("left", p.leftPalm),
          right: lay("right", p.rightPalm),
        }),
      ],
    ],
  });
}

function lay(
  side: AutoMovieHumanSide,
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionHumanPartReachArm<"handsPlaced" | "end">["props"] {
  return {
    side,
    stages: [
      {
        type: "goal",
        start: "handsPlaced",
        end: "end",
        touch: true,
        goal: {
          effector: { type: "hand", side, surface: "palm" },
          target,
          align: "contact",
          track: "frozen",
        },
      },
    ],
    recourse: ["lean"],
  };
}
