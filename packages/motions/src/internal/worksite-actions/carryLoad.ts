import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { WORK_LOAD_CARRY } from "./WORK_LOAD_CARRY";

/** Bring a load every holder shares from one mark to the next. */
export function carryLoad(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.ICarryWorkLoad>,
): ReturnType<typeof WORK_LOAD_CARRY> {
  const p: AutoMovieMotionHumanTasks.ICarryWorkLoad = context.params;
  return WORK_LOAD_CARRY(context, {
    timing: {
      phases: [
        { name: "carry", length: p.travelSeconds, fixed: true },
        { name: "carried", length: p.settleSeconds, fixed: true },
      ],
    },
    groups: [
      p.route === undefined
        ? []
        : [
            AutoMovieMotionHumanBase.travel<"carry" | "carried">({
              ...p.route,
              armSwing: 0,
              start: "carry",
              end: "carried",
            }),
          ],
      [
        AutoMovieMotionHumanCustody.share({
          prop: p.load,
          frame: p.frame,
          holders: p.holders,
          path: [
            { time: "carry", pose: p.departure },
            { time: "carried", pose: p.arrival },
          ],
        }),
      ],
    ],
  });
}
