import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { actBySide } from "../guard-pose/actBySide";
import { performLayered } from "../layered-action/performLayered";

/** Bring a held infant into the crook of the arm that holds it. */
export function cradleInfant(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IHoldInfant>,
): ReturnType<typeof performLayered> {
  const { prop, hand, approachSeconds, holdSeconds, sway }: AutoMovieMotionHumanTasks.IHoldInfant =
    context.params;

  function cradle(
    crook: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanOperand<"held"> {
    return AutoMovieMotionHumanCustody.cradle({
      prop,
      crook,
      time: "held",
      ...(sway === undefined ? {} : { sway }),
    });
  }

  return performLayered<"start" | "approach" | "held" | "relax" | "end">(
    context,
    {
      family: "holdInfant",
      decisive: "held",
      interrupts: defineHumanCuts({
        rows: [
          {
            target: "any",
            window: { start: "relax", end: 1 },
            keep: ["grip"],
          },
        ],
      }),
      timing: {
        phases: [
          { name: "approach", length: approachSeconds, fixed: true, event: false },
          { name: "held", length: holdSeconds, fixed: true, event: false },
          { name: "relax", length: 0, fixed: true },
        ],
      },
      effects: [
        hand === undefined
          ? actBySide<"held">({ type: "holder", prop }, cradle)
          : cradle(hand),
      ],
    },
  );
}
