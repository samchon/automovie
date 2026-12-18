import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { performLayered } from "../layered-action/performLayered";

/** Bed a held brick on its course, hold it there, let go and withdraw. */
export function layBrick(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.ISetBrick>,
): ReturnType<typeof performLayered> {
  const p: AutoMovieMotionHumanTasks.ISetBrick = context.params;
  return performLayered<
    "start" | "approach" | "bedded" | "released" | "end"
  >(context, {
    decisive: "bedded",
    timing: {
      phases: [
        {
          name: "approach",
          length: p.approachSeconds,
          fixed: true,
          event: false,
        },
        { name: "bedded", length: p.bedSeconds, fixed: true },
        { name: "released", length: p.withdrawSeconds, fixed: true },
      ],
    },
    effects: [
      AutoMovieMotionHumanCustody.place<"start" | "bedded" | "released" | "end">({
        prop: p.brick,
        side: p.side,
        via: p.beddingSite,
        target: { type: "rest", on: p.course },
        freedom: { type: "fixed" },
        start: "start",
        time: "bedded",
        holdEnd: "released",
        end: "end",
      }),
    ],
  });
}
